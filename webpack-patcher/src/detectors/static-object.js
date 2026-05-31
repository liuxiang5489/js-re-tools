const traverse = require('@babel/traverse').default;
const t = require('@babel/types');
const { getModuleIdFromKey, isWebpackModuleFunction } = require('../utils/ast-utils');

function detectStaticObject(ast) {
  const modules = new Map();
  const entryIds = [];

  // Strategy: find objects where most properties are functions with 3 params
  // and a __webpack_require__ function exists nearby

  traverse(ast, {
    VariableDeclarator(path) {
      const init = path.node.init;
      if (!t.isObjectExpression(init)) return;

      const result = extractModulesFromObject(init);
      if (result.moduleCount < 2) return;

      for (const [id, funcNode] of result.modules) {
        modules.set(id, funcNode);
      }
    },

    AssignmentExpression(path) {
      const right = path.node.right;
      if (!t.isObjectExpression(right)) return;

      const result = extractModulesFromObject(right);
      if (result.moduleCount < 2) return;

      for (const [id, funcNode] of result.modules) {
        modules.set(id, funcNode);
      }
    },
  });

  if (modules.size === 0) return null;

  // Find entry calls: __webpack_require__('xxx') at top level
  traverse(ast, {
    CallExpression(path) {
      const node = path.node;
      if (!t.isIdentifier(node.callee, { name: '__webpack_require__' })) return;

      // Check if at top level (not inside a module function)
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

      if (node.arguments.length >= 1) {
        const arg = node.arguments[0];
        if (t.isStringLiteral(arg)) entryIds.push(arg.value);
        else if (t.isNumericLiteral(arg)) entryIds.push(String(arg.value));
      }
    },
  });

  return { modules, entryIds, format: 'static-object' };
}

function extractModulesFromObject(objNode) {
  const modules = new Map();
  let moduleCount = 0;
  let totalProps = 0;

  for (const prop of objNode.properties) {
    if (!t.isObjectProperty(prop)) continue;
    totalProps++;

    const funcNode = prop.value;
    if (t.isFunctionExpression(funcNode) && funcNode.params.length >= 3) {
      const moduleId = getModuleIdFromKey(prop.key);
      if (moduleId !== null) {
        modules.set(moduleId, funcNode);
        moduleCount++;
      }
    }
  }

  // Heuristic: at least 60% of properties should be module functions
  if (totalProps > 0 && moduleCount / totalProps < 0.6) {
    return { modules: new Map(), moduleCount: 0 };
  }

  return { modules, moduleCount };
}

module.exports = { detectStaticObject };
