#!/usr/bin/env node

const { program } = require('commander');
const fs = require('fs');
const path = require('path');
const { deobfuscate, PASS_ORDER } = require('../src/index');

program
  .name('js-deob')
  .description('JavaScript Obfuscator.io deobfuscation tool')
  .version('1.0.0')
  .argument('[input]', 'Input JS file path')
  .option('-o, --output <file>', 'Output file path')
  .option('-p, --passes <passes>', 'Comma-separated list of passes to run')
  .option('-v, --verbose', 'Verbose output')
  .option('--stdin', 'Read from stdin')
  .option('--list-passes', 'List available passes')
  .action((input, options) => {
    if (options.listPasses) {
      console.log('Available passes:');
      PASS_ORDER.forEach(p => console.log(`  - ${p}`));
      return;
    }

    let code;

    if (options.stdin) {
      code = fs.readFileSync(0, 'utf-8');
    } else if (input) {
      const inputPath = path.resolve(input);
      if (!fs.existsSync(inputPath)) {
        console.error(`Error: Input file not found: ${inputPath}`);
        process.exit(1);
      }
      code = fs.readFileSync(inputPath, 'utf-8');
    } else {
      program.help();
      return;
    }

    try {
      const result = deobfuscate(code, {
        passes: options.passes,
        verbose: options.verbose,
      });

      if (options.output) {
        const outputPath = path.resolve(options.output);
        fs.writeFileSync(outputPath, result, 'utf-8');
        console.log(`Output written to: ${outputPath}`);
      } else {
        console.log(result);
      }
    } catch (e) {
      console.error(`Error: ${e.message}`);
      if (options.verbose) console.error(e.stack);
      process.exit(1);
    }
  });

program.parse();
