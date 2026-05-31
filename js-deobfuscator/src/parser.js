const parser = require('@babel/parser');
const generate = require('@babel/generator').default;

function parse(code) {
  return parser.parse(code, {
    sourceType: 'script',
    plugins: [
      'optionalChaining',
      'nullishCoalescingOperator',
      'classProperties',
      'decorators-legacy',
      'dynamicImport',
      'topLevelAwait',
    ],
    allowReturnOutsideFunction: true,
    errorRecovery: true,
  });
}

function generateCode(ast) {
  return generate(ast, {
    comments: false,
    jsescOption: { minimal: true },
  }).code;
}

module.exports = { parse, generateCode };
