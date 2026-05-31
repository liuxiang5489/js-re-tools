const traverse = require('@babel/traverse').default;
const t = require('@babel/types');

function removeDeadCode(ast) {
  traverse(ast, {
    IfStatement(path) {
      const test = path.node.test;
      if (t.isBooleanLiteral(test) && !test.value) {
        if (path.node.alternate) {
          path.replaceWith(path.node.alternate);
        } else {
          path.remove();
        }
      } else if (t.isBooleanLiteral(test) && test.value) {
        path.replaceWithMultiple(path.node.consequent.body || [path.node.consequent]);
      }
    },
    VariableDeclarator(path) {
      const { init } = path.node;
      if (init && t.isIdentifier(init) && init.name === 'undefined') {
        const binding = path.scope.getBinding(path.node.id.name);
        if (binding && !binding.referenced) {
          path.remove();
        }
      }
    },
    ReturnStatement(path) {
      const parent = path.getFunctionParent();
      if (!parent) return;

      const body = parent.node.body;
      if (!t.isBlockStatement(body)) return;

      const returnIndex = body.body.indexOf(path.node);
      if (returnIndex < body.body.length - 1) {
        const deadNodes = body.body.slice(returnIndex + 1);
        deadNodes.forEach(n => {
          if (path.parentPath.get('body')) {
            try {
              const stmts = path.parentPath.get('body');
              if (Array.isArray(stmts)) {
                stmts.slice(returnIndex + 1).forEach(p => p.remove());
              }
            } catch (e) {}
          }
        });
      }
    },
  });
}

module.exports = { removeDeadCode };
