const t = require('@babel/types');
const traverse = require('@babel/traverse').default;

function isRequireCall(node, requireParamName) {
  if (!t.isCallExpression(node)) return false;
  if (!t.isIdentifier(node.callee, { name: requireParamName })) return false;
  return node.arguments.length >= 1;
}

function getRequireArg(node) {
  if (!t.isCallExpression(node) || node.arguments.length < 1) return null;
  const arg = node.arguments[0];
  if (t.isStringLiteral(arg)) return arg.value;
  if (t.isNumericLiteral(arg)) return String(arg.value);
  return null;
}

function isMemberRequireCall(node, requireParamName, methodName) {
  if (!t.isCallExpression(node)) return false;
  const callee = node.callee;
  if (!t.isMemberExpression(callee)) return false;
  if (!t.isIdentifier(callee.object, { name: requireParamName })) return false;
  if (!t.isIdentifier(callee.property, { name: methodName })) return false;
  return true;
}

function getModuleIdFromKey(key) {
  if (t.isStringLiteral(key)) return key.value;
  if (t.isNumericLiteral(key)) return String(key.value);
  if (t.isIdentifier(key)) return key.name;
  return null;
}

function isWebpackModuleFunction(node) {
  if (!t.isFunctionExpression(node)) return false;
  const params = node.params;
  if (params.length < 3) return false;
  if (!t.isIdentifier(params[0])) return false;
  if (!t.isIdentifier(params[1])) return false;
  if (!t.isIdentifier(params[2])) return false;
  return true;
}

function findModuleFunctions(ast) {
  const results = [];
  traverse(ast, {
    FunctionExpression(path) {
      if (isWebpackModuleFunction(path.node)) {
        results.push({
          node: path.node,
          requireParamName: path.node.params[2].name,
        });
      }
    },
  });
  return results;
}

module.exports = {
  isRequireCall,
  getRequireArg,
  isMemberRequireCall,
  getModuleIdFromKey,
  isWebpackModuleFunction,
  findModuleFunctions,
};
