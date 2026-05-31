const traverse = require('@babel/traverse').default;
const t = require('@babel/types');

function constantFold(ast) {
  traverse(ast, {
    BinaryExpression(path) {
      const { left, right, operator } = path.node;
      if (!t.isStringLiteral(left) || !t.isStringLiteral(right)) return;

      let result;
      switch (operator) {
        case '+': result = left.value + right.value; break;
        case '===': result = left.value === right.value; break;
        case '!==': result = left.value !== right.value; break;
        case '==': result = left.value == right.value; break;
        case '!=': result = left.value != right.value; break;
        default: return;
      }

      if (typeof result === 'string') {
        path.replaceWith(t.stringLiteral(result));
      } else if (typeof result === 'boolean') {
        path.replaceWith(t.booleanLiteral(result));
      }
    },
    BinaryExpression(path) {
      const { left, right, operator } = path.node;
      if (!t.isNumericLiteral(left) || !t.isNumericLiteral(right)) return;

      let result;
      switch (operator) {
        case '+': result = left.value + right.value; break;
        case '-': result = left.value - right.value; break;
        case '*': result = left.value * right.value; break;
        case '/': result = left.value / right.value; break;
        case '%': result = left.value % right.value; break;
        case '|': result = left.value | right.value; break;
        case '&': result = left.value & right.value; break;
        case '^': result = left.value ^ right.value; break;
        case '<<': result = left.value << right.value; break;
        case '>>': result = left.value >> right.value; break;
        case '>>>': result = left.value >>> right.value; break;
        default: return;
      }

      path.replaceWith(t.numericLiteral(result));
    },
    LogicalExpression(path) {
      const { left, right, operator } = path.node;
      if (!t.isBooleanLiteral(left)) return;

      if (operator === '&&') {
        path.replaceWith(left.value ? right : left);
      } else if (operator === '||') {
        path.replaceWith(left.value ? left : right);
      }
    },
    UnaryExpression(path) {
      const { argument, operator } = path.node;
      if (operator === '!' && t.isBooleanLiteral(argument)) {
        path.replaceWith(t.booleanLiteral(!argument.value));
      }
    },
  });
}

module.exports = { constantFold };
