const { parse, generateCode } = require('./parser');
const { extractStringArray, rotateArray } = require('./passes/string-array');
const { findDecodeFunction, replaceDecodeCalls } = require('./passes/string-decode');
const { restoreControlFlow } = require('./passes/control-flow');
const { removeDeadCode } = require('./passes/dead-code');
const { unwrapIIFE } = require('./passes/iife-unwrap');
const { constantFold } = require('./passes/constant-fold');
const { renameVariables } = require('./passes/rename');

const PASS_ORDER = [
  'string-array',
  'string-decode',
  'control-flow',
  'dead-code',
  'iife-unwrap',
  'constant-fold',
  'rename',
];

function deobfuscate(code, options = {}) {
  const { passes = null, verbose = false } = options;
  const enabledPasses = passes ? passes.split(',').map(p => p.trim()) : PASS_ORDER;

  if (verbose) console.log('[*] Parsing input...');

  let ast;
  try {
    ast = parse(code);
  } catch (e) {
    throw new Error(`Parse error: ${e.message}`);
  }

  let stringArray = null;
  let arrayName = null;
  let decodeFuncCode = null;

  if (enabledPasses.includes('string-array')) {
    if (verbose) console.log('[*] Extracting string array...');
    const result = extractStringArray(ast);
    stringArray = result.stringArray;
    arrayName = result.arrayName;
    if (verbose && stringArray) {
      console.log(`    Found array: ${arrayName} with ${stringArray.length} entries`);
    }
  }

  if (enabledPasses.includes('string-decode') && arrayName && stringArray) {
    if (verbose) console.log('[*] Finding decode function...');
    decodeFuncCode = findDecodeFunction(ast, arrayName);
    if (verbose && decodeFuncCode) {
      console.log('    Decode function found');
    }

    if (verbose) console.log('[*] Replacing decode calls...');
    replaceDecodeCalls(ast, decodeFuncCode, arrayName, stringArray);
  }

  if (enabledPasses.includes('control-flow')) {
    if (verbose) console.log('[*] Restoring control flow...');
    restoreControlFlow(ast);
  }

  if (enabledPasses.includes('dead-code')) {
    if (verbose) console.log('[*] Removing dead code...');
    removeDeadCode(ast);
  }

  if (enabledPasses.includes('iife-unwrap')) {
    if (verbose) console.log('[*] Unwrapping IIFEs...');
    unwrapIIFE(ast);
  }

  if (enabledPasses.includes('constant-fold')) {
    if (verbose) console.log('[*] Folding constants...');
    constantFold(ast);
  }

  if (enabledPasses.includes('rename')) {
    if (verbose) console.log('[*] Renaming variables...');
    renameVariables(ast);
  }

  if (verbose) console.log('[*] Generating output...');

  return generateCode(ast);
}

module.exports = { deobfuscate, PASS_ORDER };
