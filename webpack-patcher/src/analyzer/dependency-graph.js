const traverse = require('@babel/traverse').default;
const t = require('@babel/types');
const { isRequireCall, getRequireArg, isMemberRequireCall } = require('../utils/ast-utils');

function buildDependencyGraph(modules) {
  const graph = new Map();

  for (const [moduleId, funcNode] of modules) {
    const deps = new Set();
    const requireParamName = funcNode.params[2] ? funcNode.params[2].name : '__webpack_require__';

    // Track aliases: var r = __webpack_require__
    const aliases = new Set([requireParamName]);

    // Create a standalone AST for traversal
    const wrapper = t.file(t.program([t.expressionStatement(
      t.callExpression(funcNode, [])
    )]));

    traverse(wrapper, {
      VariableDeclarator(path) {
        const init = path.node.init;
        if (t.isIdentifier(init) && aliases.has(init.name)) {
          if (t.isIdentifier(path.node.id)) {
            aliases.add(path.node.id.name);
          }
        }
      },
      CallExpression(path) {
        const node = path.node;
        // Skip member calls like __webpack_require__.d(), .r(), .n(), .o(), .e()
        if (t.isMemberExpression(node.callee)) return;

        // Check if this is a require call through any alias
        if (t.isIdentifier(node.callee) && aliases.has(node.callee.name)) {
          const depId = getRequireArg(node);
          if (depId !== null) {
            deps.add(depId);
          }
        }
      },
    });

    graph.set(moduleId, deps);
  }

  return graph;
}

module.exports = { buildDependencyGraph };
