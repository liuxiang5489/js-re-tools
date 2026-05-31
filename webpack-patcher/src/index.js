const { parse, generateCode } = require('./parser');
const { detectAndExtract } = require('./detectors');
const { buildDependencyGraph } = require('./analyzer/dependency-graph');
const { getTransitiveDeps, buildDepTree, formatDepTree } = require('./analyzer/transitive-deps');
const { generateOutput } = require('./generator/output');

function extractModules(code, options = {}) {
  const { moduleIds, format = 'auto', exposeGlobal = true, varName = 'webpackExport', verbose = false } = options;

  if (verbose) console.log('[*] Parsing input...');
  const ast = parse(code);

  if (verbose) console.log('[*] Detecting webpack format...');
  const detected = detectAndExtract(ast, format);
  if (!detected) {
    throw new Error('Could not detect webpack bundle format. Supported formats: webpack4 (webpackJsonp.push), webpack5 (webpackChunk.push), static object.');
  }

  const { modules, entryIds, format: detectedFormat } = detected;
  if (verbose) {
    console.log(`[*] Detected format: ${detectedFormat}`);
    console.log(`[*] Found ${modules.size} modules`);
  }

  if (!moduleIds || moduleIds.length === 0) {
    throw new Error('No target module IDs specified. Use --module-id to specify which modules to extract.');
  }

  // Validate module IDs
  for (const id of moduleIds) {
    if (!modules.has(id)) {
      throw new Error(`Module "${id}" not found. Use --list-modules to see available modules.`);
    }
  }

  if (verbose) console.log('[*] Building dependency graph...');
  const graph = buildDependencyGraph(modules);

  if (verbose) console.log('[*] Computing transitive dependencies...');
  const allDeps = getTransitiveDeps(moduleIds, graph);

  // Filter modules to only include required ones
  const requiredModules = new Map();
  for (const id of allDeps) {
    if (modules.has(id)) {
      requiredModules.set(id, modules.get(id));
    }
  }

  if (verbose) {
    console.log(`[*] Total dependencies: ${allDeps.size} (including ${moduleIds.length} target module(s))`);
    console.log(`[*] Modules to include: ${requiredModules.size}`);
    for (const missing of [...allDeps].filter(id => !modules.has(id))) {
      console.log(`[!] Warning: dependency "${missing}" not found in bundle (external module?)`);
    }
  }

  // Determine entry IDs: use user-specified ones, fall back to detected entries
  const effectiveEntryIds = moduleIds.filter(id => requiredModules.has(id));

  if (verbose) console.log('[*] Generating output...');
  const output = generateOutput(requiredModules, effectiveEntryIds, { exposeGlobal, varName });

  return {
    output,
    stats: {
      totalModules: modules.size,
      extractedModules: requiredModules.size,
      targetModules: moduleIds,
      transitiveDeps: allDeps.size,
      entryIds: effectiveEntryIds,
      format: detectedFormat,
    },
  };
}

function listModules(code, format = 'auto') {
  const ast = parse(code);
  const detected = detectAndExtract(ast, format);
  if (!detected) {
    throw new Error('Could not detect webpack bundle format.');
  }

  const { modules, entryIds, format: detectedFormat } = detected;
  const graph = buildDependencyGraph(modules);

  const moduleList = [];
  for (const [id, funcNode] of modules) {
    const deps = graph.get(id) || new Set();
    moduleList.push({
      id,
      deps: [...deps],
      size: generateCode(funcNode).length,
    });
  }

  return { format: detectedFormat, modules: moduleList, entryIds };
}

function showDeps(code, moduleId, format = 'auto') {
  const ast = parse(code);
  const detected = detectAndExtract(ast, format);
  if (!detected) {
    throw new Error('Could not detect webpack bundle format.');
  }

  const { modules } = detected;
  if (!modules.has(moduleId)) {
    throw new Error(`Module "${moduleId}" not found.`);
  }

  const graph = buildDependencyGraph(modules);
  const tree = buildDepTree(moduleId, graph);
  const allDeps = getTransitiveDeps([moduleId], graph);

  return {
    tree: formatDepTree(tree, '', true).trim(),
    totalDeps: allDeps.size - 1, // exclude self
  };
}

module.exports = { extractModules, listModules, showDeps };
