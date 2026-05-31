const t = require('@babel/types');
const traverse = require('@babel/traverse').default;

// Runtime helper stubs that may be needed
const RUNTIME_HELPERS = {
  d: `__webpack_require__.d = function(exports, definition) {
    for(var key in definition) {
      if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
        Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
      }
    }
  };`,
  r: `__webpack_require__.r = function(exports) {
    if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
      Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
    }
    Object.defineProperty(exports, '__esModule', { value: true });
  };`,
  n: `__webpack_require__.n = function(module) {
    var getter = module && module.__esModule ?
      function getDefault() { return module['default']; } :
      function getModuleExports() { return module; };
    __webpack_require__.d(getter, { a: getter });
    return getter;
  };`,
  o: `__webpack_require__.o = function(obj, prop) { return Object.prototype.hasOwnProperty.call(obj, prop); };`,
  e: `__webpack_require__.e = function() { return Promise.resolve(); };`,
};

function detectRequiredHelpers(modules) {
  const needed = new Set();

  for (const [, funcNode] of modules) {
    const wrapper = t.file(t.program([t.expressionStatement(funcNode)]));
    traverse(wrapper, {
      CallExpression(path) {
        const callee = path.node.callee;
        if (!t.isMemberExpression(callee)) return;
        if (!t.isIdentifier(callee.object, { name: '__webpack_require__' })) return;
        if (!t.isIdentifier(callee.property)) return;
        const methodName = callee.property.name;
        if (RUNTIME_HELPERS[methodName]) {
          needed.add(methodName);
        }
      },
      MemberExpression(path) {
        const obj = path.node.object;
        if (t.isIdentifier(obj, { name: '__webpack_require__' })) {
          // Detect patterns like __webpack_require__.p (access, not call)
          if (t.isIdentifier(path.node.property) && path.node.property.name === 'p') {
            needed.add('p');
          }
        }
      },
    });
  }

  // .d requires .o, .n requires .d which requires .o
  if (needed.has('d') || needed.has('n')) needed.add('o');
  if (needed.has('n')) needed.add('d');

  return needed;
}

function generateRuntimeCode(neededHelpers) {
  const parts = [];

  // __webpack_modules__ placeholder (will be filled by output.js)
  parts.push('var __webpack_modules__ = {};');
  parts.push('var __webpack_module_cache__ = {};');

  // Core __webpack_require__
  parts.push(`function __webpack_require__(moduleId) {
  if(__webpack_module_cache__[moduleId]) {
    return __webpack_module_cache__[moduleId].exports;
  }
  var module = __webpack_module_cache__[moduleId] = { exports: {} };
  __webpack_modules__[moduleId](module, module.exports, __webpack_require__);
  return module.exports;
}`);

  // Add required helper stubs in correct order
  const order = ['o', 'd', 'n', 'r', 'e', 'p'];
  for (const helper of order) {
    if (neededHelpers.has(helper)) {
      parts.push(RUNTIME_HELPERS[helper]);
    }
  }

  return parts.join('\n\n');
}

module.exports = { detectRequiredHelpers, generateRuntimeCode, RUNTIME_HELPERS };
