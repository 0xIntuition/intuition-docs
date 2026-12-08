#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  renderArtifacts,
  writeArtifacts,
  validateArtifacts,
} = require('./lib/llms-artifacts');

function run() {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-validation-'));
  try {
    const artifacts = renderArtifacts();
    writeArtifacts(stage, artifacts);
    validateArtifacts(stage, artifacts, { sources: true });
    console.log(
      'Source and generated LLM validation passed; committed mirrors were not used.',
    );
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
if (require.main === module) {
  try {
    run();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { run };
