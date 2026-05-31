const t = require('@babel/types');

function isStringArrayDeclaration(node) {
  if (!t.isVariableDeclaration(node)) return false;
  const decl = node.declarations[0];
  if (!decl || !t.isArrayExpression(decl.init)) return false;
  if (!decl.init.elements.every(el => t.isStringLiteral(el))) return false;
  return true;
}

function isWhileTrue(node) {
  return (
    t.isWhileStatement(node) &&
    t.isBooleanLiteral(node.test, { value: true })
  );
}

function isIIFE(node) {
  if (t.isCallExpression(node)) {
    return t.isFunctionExpression(node.callee) || t.isArrowFunctionExpression(node.callee);
  }
  if (t.isExpressionStatement(node)) {
    return isIIFE(node.expression);
  }
  return false;
}

function getIIFEBody(node) {
  let expr = node;
  if (t.isExpressionStatement(node)) {
    expr = node.expression;
  }
  if (t.isCallExpression(expr) && t.isFunctionExpression(expr.callee)) {
    return expr.callee.body.body;
  }
  if (t.isUnaryExpression(expr) && t.isCallExpression(expr.argument)) {
    return getIIFEBody(expr.argument);
  }
  return null;
}

function isStringLiteral(node) {
  return t.isStringLiteral(node) || t.isNumericLiteral(node);
}

function getLiteralValue(node) {
  if (t.isStringLiteral(node)) return node.value;
  if (t.isNumericLiteral(node)) return node.value;
  if (t.isBooleanLiteral(node)) return node.value;
  return undefined;
}

module.exports = {
  isStringArrayDeclaration,
  isWhileTrue,
  isIIFE,
  getIIFEBody,
  isStringLiteral,
  getLiteralValue,
};
