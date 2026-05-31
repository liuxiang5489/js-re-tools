const traverse = require('@babel/traverse').default;
const t = require('@babel/types');

function unwrapIIFE(ast) {
  traverse(ast, {
    ExpressionStatement(path) {
      const expr = path.node.expression;
      if (!t.isCallExpression(expr)) return;

      let callee = expr.callee;
      let isUnaryIIFE = false;

      if (t.isUnaryExpression(callee)) {
        callee = callee.argument;
        isUnaryIIFE = true;
      }

      if (!t.isFunctionExpression(callee)) return;
      if (callee.async || callee.generator) return;

      const params = callee.params;
      const args = expr.arguments;

      if (params.length !== args.length) return;

      const body = callee.body.body;
      const replacements = [];

      for (let i = 0; i < params.length; i++) {
        if (t.isIdentifier(params[i])) {
          replacements.push(
            t.variableDeclaration('const', [
              t.variableDeclarator(params[i], args[i]),
            ])
          );
        }
      }

      path.replaceWithMultiple([...replacements, ...body]);
    },
  });
}

module.exports = { unwrapIIFE };
