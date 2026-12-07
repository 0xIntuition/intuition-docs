'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { validateVersionsOptions } = require('@docusaurus/plugin-content-docs/lib/versions/validation.js');

const ROOT = path.resolve(__dirname, '..');
const availableVersions = ['current', ...require('../_data_versions.json')];

function loadDocsOptions(nodeEnv, filter) {
  const env = { ...process.env, NODE_ENV: nodeEnv };
  delete env.DOCS_VERSIONS;
  if (filter !== undefined) env.DOCS_VERSIONS = filter;
  return JSON.parse(execFileSync(process.execPath, [
    '-e',
    "console.log(JSON.stringify(require('./docusaurus.config').presets[0][1].docs))",
  ], { cwd: ROOT, env, encoding: 'utf8' }));
}

for (const [label, filter, expectedLastVersion] of [
  ['current only', 'current', 'current'],
  ['V1 only', 'v1', 'v1'],
  ['both versions', ' current, v1 ', 'v1'],
  ['both versions reversed', 'v1,current', 'v1'],
  ['unfiltered', undefined, 'v1'],
  ['empty filter', '', 'v1'],
]) {
  test(`Docusaurus accepts development version options: ${label}`, () => {
    const options = loadDocsOptions('development', filter);
    assert.doesNotThrow(() => validateVersionsOptions(availableVersions, options));
    assert.equal(options.lastVersion, expectedLastVersion);
  });
}

for (const filter of ['future', 'current,future', 'v1,future', ' , ']) {
  test(`Docusaurus rejects invalid development version filter: ${JSON.stringify(filter)}`, () => {
    const options = loadDocsOptions('development', filter);
    assert.throws(() => validateVersionsOptions(availableVersions, options), /invalid|unknown|empty array/i);
  });
}

test('production keeps V1 as the default and includes both versions regardless of the development filter', () => {
  for (const filter of [undefined, 'current', 'v1', 'current,v1', 'future']) {
    const options = loadDocsOptions('production', filter);
    assert.doesNotThrow(() => validateVersionsOptions(availableVersions, options));
    assert.equal(options.lastVersion, 'v1');
    assert.equal(options.onlyIncludeVersions, undefined);
    assert.equal(options.includeCurrentVersion, true);
    assert.equal(options.versions.current.path, '');
    assert.equal(options.versions.v1.path, 'v1');
  }
});
