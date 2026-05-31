const traverse = require('@babel/traverse').default;
const t = require('@babel/types');
const { getModuleIdFromKey } = require('../utils/ast-utils');

function detectWebpack4(ast) {
  const modules = new Map();
  const entryIds = [];

  // First pass: find aliases for webpackJsonp
  const aliases = new Set(['webpackJsonp']);
  traverse(ast, {
    VariableDeclarator(path) {
      const init = path.node.init;
      if (t.isIdentifier(init) && init.name === 'webpackJsonp') {
        if (t.isIdentifier(path.node.id)) {
          aliases.add(path.node.id.name);
        }
      }
      // window.webpackJsonp or self.webpackJsonp
      if (t.isMemberExpression(init) && t.isIdentifier(init.object) &&
          (init.object.name === 'window' || init.object.name === 'self') &&
          t.isIdentifier(init.property, { name: 'webpackJsonp' })) {
        if (t.isIdentifier(path.node.id)) {
          aliases.add(path.node.id.name);
        }
      }
    },
  });

  // Second pass: find all push calls and extract modules
  traverse(ast, {
    CallExpression(path) {
      const node = path.node;
      if (!isWebpack4Push(node, aliases)) return;

      const arg = node.arguments[0];
      if (!t.isArrayExpression(arg)) return;

      const elements = arg.elements;
      // [chunkId, modulesObj, entryArray]
      if (elements.length < 2) return;

      const modulesObj = elements[1];
      if (!t.isObjectExpression(modulesObj)) return;

      // Extract modules
      for (const prop of modulesObj.properties) {
        if (!t.isObjectProperty(prop) && !t.isObjectMethod(prop)) continue;
        const moduleId = getModuleIdFromKey(prop.key);
        if (moduleId === null) continue;

        const funcNode = t.isObjectProperty(prop) ? prop.value : prop;
        if (t.isFunctionExpression(funcNode) || t.isObjectMethod(prop)) {
          modules.set(moduleId, t.isObjectMethod(prop) ? prop : funcNode);
        }
      }

      // Extract entry IDs from the third element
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

  if (modules.size === 0) return null;
  return { modules, entryIds, format: 'webpack4' };
}

function isWebpack4Push(node, aliases) {
  // Match: xxx.push(...)
  if (!t.isCallExpression(node)) return false;
  const callee = node.callee;
  if (!t.isMemberExpression(callee)) return false;
  if (!t.isIdentifier(callee.property, { name: 'push' })) return false;

  const obj = callee.object;
  // Direct: webpackJsonp.push
  if (t.isIdentifier(obj) && aliases.has(obj.name)) return true;
  // Member: window.webpackJsonp.push or self.webpackJsonp.push
  if (t.isMemberExpression(obj)) {
    const innerObj = obj.object;
    if (t.isIdentifier(innerObj) && (innerObj.name === 'window' || innerObj.name === 'self')) {
      if (t.isIdentifier(obj.property) && aliases.has(obj.property.name)) return true;
    }
  }

  return false;
}

module.exports = { detectWebpack4 };
