const { detectWebpack4 } = require('./webpack4');
const { detectWebpack5 } = require('./webpack5');
const { detectStaticObject } = require('./static-object');

function detectAndExtract(ast, format = 'auto') {
  const detectors = [];

  if (format === 'auto' || format === 'webpack4') detectors.push(detectWebpack4);
  if (format === 'auto' || format === 'webpack5') detectors.push(detectWebpack5);
  if (format === 'auto' || format === 'static') detectors.push(detectStaticObject);

  for (const detector of detectors) {
    const result = detector(ast);
    if (result && result.modules.size > 0) {
      return result;
    }
  }

  return null;
}

module.exports = { detectAndExtract };
