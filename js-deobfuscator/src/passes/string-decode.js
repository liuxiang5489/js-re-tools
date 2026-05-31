const traverse = require('@babel/traverse').default;
const t = require('@babel/types');
const { evalInSandbox } = require('../utils/eval-safe');

function findDecodeFunction(ast, arrayName) {
  let decodeFuncCode = null;

  traverse(ast, {
    FunctionDeclaration(path) {
      const { id, body } = path.node;
      if (!id || !id.name) return;

      const bodyStr = JSON.stringify(body);
      if (bodyStr.includes(arrayName) || /_0x/.test(id.name)) {
        decodeFuncCode = `var ${id.name} = ${generateFuncCode(path.node)};`;
        path.remove();
      }
    },
    VariableDeclarator(path) {
      if (t.isFunctionExpression(path.node.init)) {
        const name = path.node.id.name;
        if (/_0x/.test(name)) {
          decodeFuncCode = `var ${name} = ${generateFuncCode(path.node.init)};`;
          path.remove();
        }
      }
    },
  });

  return decodeFuncCode;
}

function generateFuncCode(node) {
  const generate = require('@babel/generator').default;
  return generate(t.expressionStatement(node)).code.replace(/;$/, '');
}

function replaceDecodeCalls(ast, decodeFuncCode, arrayName, stringArray) {
  if (!decodeFuncCode) return;

  const sandboxCode = `
    var ${arrayName} = ${JSON.stringify(stringArray)};
    ${decodeFuncCode}
  `;

  traverse(ast, {
    CallExpression(path) {
      const { callee, arguments: args } = path.node;
      if (!t.isIdentifier(callee)) return;

      const allLiterals = args.every(arg => t.isStringLiteral(arg) || t.isNumericLiteral(arg));
      if (!allLiterals || args.length === 0) return;

      const argValues = args.map(a => a.value);
      const testCode = `${sandboxCode}; ${callee.name}(${argValues.map(v => JSON.stringify(v)).join(',')})`;
      const result = evalInSandbox(testCode);

      if (typeof result === 'string') {
        path.replaceWith(t.stringLiteral(result));
      }
    },
    MemberExpression(path) {
      const { object, property } = path.node;
      if (!t.isIdentifier(object) || object.name !== arrayName) return;

      let index;
      if (t.isNumericLiteral(property)) {
        index = property.value;
      } else if (t.isStringLiteral(property)) {
        index = parseInt(property.value, 10);
      }

      if (index !== undefined && index < stringArray.length) {
        path.replaceWith(t.stringLiteral(stringArray[index]));
      }
    },
  });
}

module.exports = { findDecodeFunction, replaceDecodeCalls };
