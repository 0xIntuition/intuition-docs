#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const {
  ROOT,
  renderArtifacts,
  writeArtifacts,
  validateArtifacts,
  checkArtifacts,
  artifactHashes,
  assertComplete,
} = require('./lib/llms-artifacts');
const { git, workingFingerprint } = require('./lib/llms-inputs');

function publishArtifacts(stage, destination, artifacts) {
  assertComplete(artifacts);
  checkArtifacts(stage, artifacts);
  // Use the validated bytes, never an earlier committed/cache copy.
  writeArtifacts(destination, artifacts);
  checkArtifacts(destination, artifacts);
}
function run({
  root = ROOT,
  generate = renderArtifacts,
  validate = validateArtifacts,
  verifyBuild = () => require('./validate-built-docs').run({ root, phase: 5 }),
  build = () =>
    execFileSync(
      process.execPath,
      [require.resolve('@docusaurus/core/bin/docusaurus.mjs'), 'build'],
      {
        cwd: root,
        stdio: 'inherit',
        env: process.env,
      },
    ),
} = {}) {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-build-'));
  const destination = path.join(root, 'build');
  const previous = process.env.LLMS_STATIC_DIR;
  try {
    const source = git(['rev-parse', 'HEAD'], { root });
    const inputs = workingFingerprint(root);
    const artifacts = generate({ rootDir: root });
    writeArtifacts(stage, artifacts);
    validate(stage, artifacts, { root, sources: true });
    // Docusaurus must also see generated bundles while resolving page links,
    // even when all six committed mirrors are absent.
    process.env.LLMS_STATIC_DIR = stage;
    fs.rmSync(destination, { recursive: true, force: true });
    build();
    if (
      source !== git(['rev-parse', 'HEAD'], { root }) ||
      inputs !== workingFingerprint(root)
    )
      throw new Error(
        'Source inputs changed during the site build; restart from one revision',
      );
    publishArtifacts(stage, destination, artifacts);
    const result = verifyBuild();
    if (result.errors.length) throw new Error(result.errors.join('\n'));
    const evidence = {
      source,
      inputFingerprint: inputs,
      outputs: artifactHashes(artifacts),
    };
    fs.writeFileSync(
      path.join(destination, 'llms-build.json'),
      JSON.stringify(evidence, null, 2) + '\n',
    );
    console.log(
      `Validated site and six LLM exports from ${source} (${inputs}).`,
    );
    return evidence;
  } catch (error) {
    // A failed command must not leave a publishable partial site behind.
    fs.rmSync(destination, { recursive: true, force: true });
    throw error;
  } finally {
    if (previous === undefined) delete process.env.LLMS_STATIC_DIR;
    else process.env.LLMS_STATIC_DIR = previous;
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
module.exports = { run, publishArtifacts };
