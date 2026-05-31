const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { extractModules, listModules, showDeps } = require('../src/index');

const fixtureDir = path.join(__dirname, 'fixtures');

function readFixture(name) {
  return fs.readFileSync(path.join(fixtureDir, name), 'utf-8');
}

describe('Format Detection', () => {
  it('detects webpack4 format', () => {
    const code = readFixture('webpack4-basic.js');
    const result = listModules(code);
    assert.strictEqual(result.format, 'webpack4');
    assert.strictEqual(result.modules.length, 4);
  });

  it('detects webpack5 format', () => {
    const code = readFixture('webpack5-basic.js');
    const result = listModules(code);
    assert.strictEqual(result.format, 'webpack5');
    assert.strictEqual(result.modules.length, 3);
  });

  it('detects static object format', () => {
    const code = readFixture('static-object.js');
    const result = listModules(code);
    assert.strictEqual(result.format, 'static-object');
    assert.strictEqual(result.modules.length, 3);
  });
});

describe('Module Listing', () => {
  it('lists all module IDs in webpack4', () => {
    const code = readFixture('webpack4-basic.js');
    const result = listModules(code);
    const ids = result.modules.map(m => m.id);
    assert.deepStrictEqual(ids.sort(), ['app', 'config', 'math', 'utils']);
  });

  it('detects entry IDs in webpack4', () => {
    const code = readFixture('webpack4-basic.js');
    const result = listModules(code);
    assert.deepStrictEqual(result.entryIds, ['app']);
  });
});

describe('Extraction - webpack4', () => {
  it('extracts a single module with its dependencies', () => {
    const code = readFixture('webpack4-basic.js');
    const result = extractModules(code, { moduleIds: ['app'] });
    assert.ok(result.output.length > 0);
    // app depends on utils and config; utils depends on math
    assert.strictEqual(result.stats.extractedModules, 4);
  });

  it('extracts only the requested subtree', () => {
    const code = readFixture('webpack4-basic.js');
    const result = extractModules(code, { moduleIds: ['utils'] });
    // utils depends on math, so 2 modules
    assert.strictEqual(result.stats.extractedModules, 2);
  });

  it('extracts a module with no dependencies', () => {
    const code = readFixture('webpack4-basic.js');
    const result = extractModules(code, { moduleIds: ['config'] });
    assert.strictEqual(result.stats.extractedModules, 1);
  });

  it('handles multiple target modules', () => {
    const code = readFixture('webpack4-basic.js');
    const result = extractModules(code, { moduleIds: ['math', 'config'] });
    assert.strictEqual(result.stats.extractedModules, 2);
  });

  it('output is valid JavaScript', () => {
    const code = readFixture('webpack4-basic.js');
    const result = extractModules(code, { moduleIds: ['app'] });
    assert.doesNotThrow(() => {
      require('@babel/parser').parse(result.output, { sourceType: 'script' });
    });
  });

  it('output executes correctly in sandbox', () => {
    const code = readFixture('webpack4-basic.js');
    const result = extractModules(code, { moduleIds: ['app'], exposeGlobal: true, varName: 'testOutput' });
    const sandbox = { global: {} };
    vm.runInNewContext(result.output, sandbox);
    assert.strictEqual(sandbox.global.testOutput.result, 'Result: 3');
    assert.strictEqual(sandbox.global.testOutput.config.debug, true);
  });
});

describe('Extraction - webpack5', () => {
  it('extracts modules from webpack5 bundle', () => {
    const code = readFixture('webpack5-basic.js');
    const result = extractModules(code, { moduleIds: ['300'] });
    assert.strictEqual(result.stats.extractedModules, 3);
    assert.ok(result.output.includes('__webpack_modules__'));
  });

  it('output executes correctly', () => {
    const code = readFixture('webpack5-basic.js');
    const result = extractModules(code, { moduleIds: ['300'], exposeGlobal: true, varName: 'out' });
    const sandbox = { global: {} };
    vm.runInNewContext(result.output, sandbox);
    assert.strictEqual(sandbox.global.out.result, 11); // process(5) = double(5)+1 = 11
  });
});

describe('Extraction - static-object', () => {
  it('extracts modules from static object format', () => {
    const code = readFixture('static-object.js');
    const result = extractModules(code, { moduleIds: ['main'] });
    assert.strictEqual(result.stats.extractedModules, 3);
  });

  it('output executes correctly', () => {
    const code = readFixture('static-object.js');
    const result = extractModules(code, { moduleIds: ['main'], exposeGlobal: true, varName: 'out' });
    const sandbox = { global: {} };
    vm.runInNewContext(result.output, sandbox);
    assert.strictEqual(sandbox.global.out.status, 'initialized and running');
  });
});

describe('Error Handling', () => {
  it('throws on unknown format', () => {
    assert.throws(() => {
      extractModules('var x = 1;', { moduleIds: ['x'] });
    }, /Could not detect webpack bundle format/);
  });

  it('throws on missing module ID', () => {
    const code = readFixture('webpack4-basic.js');
    assert.throws(() => {
      extractModules(code, { moduleIds: ['nonexistent'] });
    }, /not found/);
  });

  it('throws when no module IDs specified', () => {
    const code = readFixture('webpack4-basic.js');
    assert.throws(() => {
      extractModules(code, { moduleIds: [] });
    }, /No target module IDs specified/);
  });
});

describe('Dependency Tree', () => {
  it('shows dependency tree', () => {
    const code = readFixture('webpack4-basic.js');
    const result = showDeps(code, 'app');
    assert.ok(result.tree.includes('utils'));
    assert.ok(result.tree.includes('config'));
    assert.ok(result.tree.includes('math'));
    assert.strictEqual(result.totalDeps, 3);
  });
});
