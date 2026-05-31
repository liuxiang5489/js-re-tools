const traverse = require('@babel/traverse').default;
const t = require('@babel/types');
const { getModuleIdFromKey } = require('../utils/ast-utils');

function detectWebpack5(ast) {
  const modules = new Map();
  const entryIds = [];

  // Pattern 1: (self.webpackChunkX = self.webpackChunkX || []).push([...])
  const found = extractFromChunkPush(ast, modules, entryIds);

  // Pattern 2: IIFE with __webpack_modules__ object
  if (!found) {
    extractFromModulesObject(ast, modules, entryIds);
  }

  if (modules.size === 0) return null;
  return { modules, entryIds, format: 'webpack5' };
}

function extractFromChunkPush(ast, modules, entryIds) {
  let found = false;

  // Find aliases for webpackChunk variables
  const chunkVarNames = new Set();
  traverse(ast, {
    AssignmentExpression(path) {
      const left = path.node.left;
      if (t.isMemberExpression(left)) {
        if (t.isIdentifier(left.property) && left.property.name.startsWith('webpackChunk')) {
          // self.webpackChunkX = ...
          if (t.isIdentifier(left.object) && (left.object.name === 'self' || left.object.name === 'window')) {
            chunkVarNames.add(left.property.name);
          }
        }
      }
    },
    VariableDeclarator(path) {
      const init = path.node.init;
      // var X = self.webpackChunkY
      if (t.isMemberExpression(init) && t.isIdentifier(init.property) &&
          init.property.name.startsWith('webpackChunk')) {
        if (t.isIdentifier(path.node.id)) {
          chunkVarNames.add(path.node.id.name);
        }
      }
    },
  });

  traverse(ast, {
    CallExpression(path) {
      const node = path.node;
      if (!isChunkPush(node, chunkVarNames)) return;

      const arg = node.arguments[0];
      if (!t.isArrayExpression(arg)) return;

      const elements = arg.elements;
      // [chunkIds, modulesObj, entryFuncOrArray]
      if (elements.length < 2) return;

      // Extract modules from second element (if it's an object with modules)
      const modulesObj = elements[1];
      if (t.isObjectExpression(modulesObj) && modulesObj.properties.length > 0) {
        for (const prop of modulesObj.properties) {
          if (!t.isObjectProperty(prop) && !t.isObjectMethod(prop)) continue;
          const moduleId = getModuleIdFromKey(prop.key);
          if (moduleId === null) continue;
          const funcNode = t.isObjectProperty(prop) ? prop.value : prop;
          if (t.isFunctionExpression(funcNode) || t.isObjectMethod(prop)) {
            modules.set(moduleId, t.isObjectMethod(prop) ? prop : funcNode);
            found = true;
          }
        }
      }

      // Third element can be entry function or array of entry IDs
      if (elements.length >= 3) {
        const entries = elements[2];
        if (t.isArrayExpression(entries)) {
          for (const el of entries.elements) {
            if (t.isNumericLiteral(el)) entryIds.push(String(el.value));
            else if (t.isStringLiteral(el)) entryIds.push(el.value);
          }
        }
      }
    },
  });

  return found;
}

function isChunkPush(node, chunkVarNames) {
  if (!t.isCallExpression(node)) return false;
  const callee = node.callee;
  if (!t.isMemberExpression(callee)) return false;
  if (!t.isIdentifier(callee.property, { name: 'push' })) return false;

  const obj = callee.object;
  // (self.webpackChunkX = self.webpackChunkX || []).push
  if (t.isSequenceExpression(obj)) {
    // Verify the sequence contains a webpackChunk assignment
    for (const expr of obj.expressions) {
      if (t.isAssignmentExpression(expr) && t.isMemberExpression(expr.left)) {
        if (t.isIdentifier(expr.left.property) && expr.left.property.name.startsWith('webpackChunk')) {
          return true;
        }
      }
    }
    return false;
  }
  // direct variable.push
  if (t.isIdentifier(obj) && chunkVarNames.has(obj.name)) return true;
  // Assignment expression: (self.webpackChunkX = ...).push
  if (t.isAssignmentExpression(obj) && t.isMemberExpression(obj.left)) {
    if (t.isIdentifier(obj.left.property) && obj.left.property.name.startsWith('webpackChunk')) {
      return true;
    }
  }

  return false;
}

function extractFromModulesObject(ast, modules, entryIds) {
  // Look for var __webpack_modules__ = { ... } inside an IIFE (webpack5 pattern)
  // Must be inside a function scope (IIFE), not at top level (static-object)
  traverse(ast, {
    VariableDeclarator(path) {
      const id = path.node.id;
      const init = path.node.init;
      if (!t.isObjectExpression(init)) return;
      if (!t.isIdentifier(id)) return;
      if (!id.name.includes('webpack_modules')) return;

      // Must be inside a function (IIFE), not at top level
      let parentFunc = path.getFunctionParent();
      if (!parentFunc) return;

      // Check if properties look like module functions
      let moduleCount = 0;
      for (const prop of init.properties) {
        if (!t.isObjectProperty(prop)) continue;
        const val = prop.value;
        if (t.isFunctionExpression(val) && val.params.length >= 3) {
          moduleCount++;
        }
      }
      if (moduleCount < 2) return;

      // Extract modules
      for (const prop of init.properties) {
        if (!t.isObjectProperty(prop)) continue;
        const moduleId = getModuleIdFromKey(prop.key);
        if (moduleId === null) continue;
        if (t.isFunctionExpression(prop.value) && prop.value.params.length >= 3) {
          modules.set(moduleId, prop.value);
        }
      }
    },
  });

  // Find entry calls: __webpack_require__('xxx') at top level
  traverse(ast, {
    CallExpression(path) {
      const node = path.node;
      // Check if it's a top-level require call (not inside a module function)
      if (!t.isIdentifier(node.callee)) return;
      const name = node.callee.name;
      if (name !== '__webpack_require__') return;

      // Check if this call is at the top level (not inside a module function)
      let parent = path.parentPath;
      let insideModule = false;
      while (parent) {
        if (t.isFunctionExpression(parent.node) && parent.node.params.length >= 3) {
          insideModule = true;
          break;
        }
        parent = parent.parentPath;
      }
      if (insideModule) return;

      // Extract entry ID
      if (node.arguments.length >= 1) {
        const arg = node.arguments[0];
        if (t.isStringLiteral(arg)) entryIds.push(arg.value);
        else if (t.isNumericLiteral(arg)) entryIds.push(String(arg.value));
      }
    },
  });
}

module.exports = { detectWebpack5 };
