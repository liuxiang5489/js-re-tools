const traverse = require('@babel/traverse').default;
const t = require('@babel/types');
const { isStringArrayDeclaration } = require('../utils/ast-utils');

function extractStringArray(ast) {
  let stringArray = null;
  let arrayName = null;

  traverse(ast, {
    VariableDeclaration(path) {
      if (isStringArrayDeclaration(path.node)) {
        const decl = path.node.declarations[0];
        arrayName = decl.id.name;
        stringArray = decl.init.elements.map(el => el.value);
        path.remove();
        path.stop();
      }
    },
  });

  return { arrayName, stringArray };
}

function rotateArray(arr, count) {
  const len = arr.length;
  const shift = ((count % len) + len) % len;
  return [...arr.slice(shift), ...arr.slice(0, shift)];
}

module.exports = { extractStringArray, rotateArray };
