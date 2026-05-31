const traverse = require('@babel/traverse').default;
const t = require('@babel/types');

function renameVariables(ast) {
  const nameMap = new Map();
  let counter = 0;

  traverse(ast, {
    MemberExpression(path) {
      if (t.isStringLiteral(path.node.property)) {
        const objName = path.node.object.name;
        const propName = path.node.property.value;
        if (objName && /_0x/.test(objName)) {
          nameMap.set(objName, propName);
        }
      }
    },
    CallExpression(path) {
      const callee = path.node.callee;
      if (t.isMemberExpression(callee) && t.isStringLiteral(callee.property)) {
        const objName = callee.object.name;
        const methodName = callee.property.value;
        if (objName && /_0x/.test(objName)) {
          nameMap.set(objName, methodName);
        }
      }
    },
  });

  traverse(ast, {
    Identifier(path) {
      if (!/_0x/.test(path.node.name)) return;
      if (path.isFunctionDeclaration() || path.isFunctionExpression()) return;

      const newName = nameMap.get(path.node.name) || `var_${counter++}`;
      path.node.name = newName;
    },
  });
}

module.exports = { renameVariables };
