#!/usr/bin/env node

const { program } = require('commander');
const fs = require('fs');
const path = require('path');
const { extractModules, listModules, showDeps } = require('../src/index');

program
  .name('webpack-patcher')
  .description('Webpack module extraction tool for JavaScript reverse engineering')
  .version('1.0.0')
  .argument('<input>', 'Input webpack bundle JS file')
  .option('-m, --module-id <ids>', 'Target module ID(s), comma-separated')
  .option('-o, --output <file>', 'Output file path (default: stdout)')
  .option('-l, --list-modules', 'List all detected modules')
  .option('-d, --show-deps', 'Show dependency tree for --module-id')
  .option('--expose <varName>', 'Expose result as global variable', 'webpackExport')
  .option('--no-expose', 'Do not expose result globally')
  .option('--format <format>', 'Force format: webpack4, webpack5, static, auto', 'auto')
  .option('-v, --verbose', 'Verbose output')
  .action((input, options) => {
    const inputPath = path.resolve(input);
    if (!fs.existsSync(inputPath)) {
      console.error(`Error: Input file not found: ${inputPath}`);
      process.exit(1);
    }

    const code = fs.readFileSync(inputPath, 'utf-8');

    try {
      // List modules mode
      if (options.listModules) {
        const result = listModules(code, options.format);
        console.log(`Format detected: ${result.format}`);
        console.log(`Total modules: ${result.modules.length}`);
        if (result.entryIds.length > 0) {
          console.log(`Entry IDs: ${result.entryIds.join(', ')}`);
        }
        console.log('');
        console.log('Module ID'.padEnd(30) + 'Size'.padEnd(10) + 'Dependencies');
        console.log('-'.repeat(80));
        for (const mod of result.modules) {
          const sizeStr = `${(mod.size / 1024).toFixed(1)}KB`;
          const depsStr = mod.deps.length > 0 ? `[${mod.deps.join(', ')}]` : '[]';
          console.log(mod.id.padEnd(30) + sizeStr.padEnd(10) + depsStr);
        }
        return;
      }

      // Show deps mode
      if (options.showDeps) {
        if (!options.moduleId) {
          console.error('Error: --module-id is required with --show-deps');
          process.exit(1);
        }
        const moduleId = options.moduleId.split(',')[0].trim();
        const result = showDeps(code, moduleId, options.format);
        console.log(`Module "${moduleId}" dependency tree:`);
        console.log(moduleId);
        console.log(result.tree);
        console.log(`\nTotal transitive dependencies: ${result.totalDeps}`);
        return;
      }

      // Extract mode
      if (!options.moduleId) {
        console.error('Error: --module-id is required for extraction. Use --list-modules to see available modules.');
        process.exit(1);
      }

      const moduleIds = options.moduleId.split(',').map(id => id.trim());
      const result = extractModules(code, {
        moduleIds,
        format: options.format,
        exposeGlobal: options.expose,
        varName: options.expose,
        verbose: options.verbose,
      });

      if (options.output) {
        const outputPath = path.resolve(options.output);
        fs.writeFileSync(outputPath, result.output, 'utf-8');
        console.log(`Output written to: ${outputPath}`);
        if (options.verbose) {
          console.log(`Stats: ${result.stats.extractedModules} modules, format: ${result.stats.format}`);
        }
      } else {
        console.log(result.output);
      }
    } catch (e) {
      console.error(`Error: ${e.message}`);
      if (options.verbose) console.error(e.stack);
      process.exit(1);
    }
  });

program.parse();
