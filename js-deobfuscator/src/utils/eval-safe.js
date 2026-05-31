const vm = require('vm');

function evalInSandbox(code, context = {}, timeout = 5000) {
  const sandbox = {
    ...context,
    console: { log: () => {}, warn: () => {}, error: () => {} },
    String,
    Number,
    Boolean,
    Array,
    Object,
    Math,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    undefined,
    NaN,
    Infinity,
  };

  try {
    const script = new vm.Script(code);
    const ctx = vm.createContext(sandbox);
    return script.runInContext(ctx, { timeout });
  } catch (e) {
    return undefined;
  }
}

function evalFunction(funcCode, args = [], timeout = 5000) {
  const wrappedCode = `(function() { ${funcCode} })()`;
  return evalInSandbox(wrappedCode, {}, timeout);
}

module.exports = { evalInSandbox, evalFunction };
