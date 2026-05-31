const traverse = require('@babel/traverse').default;
const t = require('@babel/types');
const { isWhileTrue } = require('../utils/ast-utils');

function restoreControlFlow(ast) {
  traverse(ast, {
    WhileStatement(path) {
      if (!isWhileTrue(path.node)) return;

      const body = path.node.body;
      if (!t.isBlockStatement(body)) return;

      const switchStmt = body.body.find(s => t.isSwitchStatement(s));
      if (!switchStmt) return;

      const discriminant = switchStmt.discriminant.name;
      const cases = new Map();

      for (const switchCase of switchStmt.cases) {
        const testVal = switchCase.test ? switchCase.test.value : 'default';
        const statements = switchCase.consequent.filter(s => !t.isBreakStatement(s));
        cases.set(testVal, statements);
      }

      const orderedStatements = [];
      let currentCase = switchStmt.cases[0]?.test?.value;

      const visited = new Set();
      while (currentCase !== undefined && !visited.has(currentCase)) {
        visited.add(currentCase);
        const stmts = cases.get(currentCase) || [];
        orderedStatements.push(...stmts);

        currentCase = undefined;
        for (const stmt of stmts) {
          const assignment = findAssignment(stmt, discriminant);
          if (assignment !== undefined) {
            currentCase = assignment;
            break;
          }
        }
      }

      if (orderedStatements.length > 0) {
        path.replaceWithMultiple(orderedStatements);
      }
    },
  });
}

function findAssignment(node, varName) {
  if (t.isExpressionStatement(node) && t.isAssignmentExpression(node.expression)) {
    const { left, right } = node.expression;
    if (t.isIdentifier(left) && left.name === varName && t.isNumericLiteral(right)) {
      return right.value;
    }
  }
  return undefined;
}

module.exports = { restoreControlFlow };
