'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { versions } = require('../../docs-versions.config');
const ROOT = path.resolve(__dirname, '../..');
const FORMATS = Object.freeze({
  index: 'llms.txt',
  medium: 'llms-medium.txt',
  full: 'llms-full.txt',
});
const OUTPUTS = Object.freeze(
  Object.values(versions).flatMap((version) =>
    Object.entries(FORMATS).map(([format, filename]) =>
      Object.freeze({
        version: version.name,
        format,
        filename,
        relativePath: path.posix.join(
          version.llmsDir.replace(/^static\/?/, ''),
          filename,
        ),
        repositoryPath: path.posix.join(version.llmsDir, filename),
      }),
    ),
  ),
);

function inventory(
  selected = Object.values(versions),
  formats = Object.keys(FORMATS),
) {
  const names = new Set(selected.map((version) => version.name));
  return OUTPUTS.filter(
    (output) => names.has(output.version) && formats.includes(output.format),
  );
}

function renderArtifacts({
  selected = Object.values(versions),
  formats = Object.keys(FORMATS),
  rootDir = ROOT,
} = {}) {
  const generator = require('../generate-llms-full');
  const sections = new Map(
    selected.map((version) => {
      const pages = generator.parseSections(version, { rootDir });
      if (!pages.length)
        throw new Error(`No authored pages found for ${version.label}`);
      return [version.name, pages];
    }),
  );
  const formatters = {
    index: generator.generateIndexTxt,
    medium: generator.generateMediumTxt,
    full: generator.generateFullTxt,
  };
  return inventory(selected, formats).map((output) => ({
    ...output,
    content: formatters[output.format](
      sections.get(output.version),
      versions[output.version],
      { rootDir, manifest: generator.readManifest(rootDir) },
    ),
  }));
}

// Reject symlinked directories/files before reading or writing publication paths.
function artifactPath(directory, relativePath) {
  const root = path.resolve(directory);
  const file = path.resolve(root, relativePath);
  if (!file.startsWith(root + path.sep))
    throw new Error(`Output escapes artifact directory: ${relativePath}`);
  for (let current = file; ; current = path.dirname(current)) {
    if (fs.lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink())
      throw new Error(`Symlink in artifact path: ${current}`);
    if (current === root) break;
  }
  return file;
}

function writeArtifacts(directory, artifacts) {
  const paths = artifacts.map((output) =>
    artifactPath(directory, output.relativePath),
  );
  // Rendering and path validation must finish before the first write.
  for (const [index, file] of paths.entries()) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, artifacts[index].content, 'utf8');
  }
}

function checkArtifacts(directory, artifacts = renderArtifacts()) {
  const failures = [];
  for (const output of artifacts) {
    const file = artifactPath(directory, output.relativePath);
    if (!fs.existsSync(file)) failures.push(`Missing: ${output.relativePath}`);
    else if (!fs.readFileSync(file).equals(Buffer.from(output.content)))
      failures.push(`Stale: ${output.relativePath}`);
  }
  if (failures.length) throw new Error(failures.join('\n'));
}

function artifactHashes(artifacts) {
  return Object.fromEntries(
    artifacts.map(({ relativePath, content }) => [
      relativePath,
      createHash('sha256').update(content).digest('hex'),
    ]),
  );
}

function assertComplete(artifacts) {
  const expected = OUTPUTS.map((output) => output.relativePath).sort();
  const actual = artifacts.map((output) => output.relativePath).sort();
  if (JSON.stringify(expected) !== JSON.stringify(actual))
    throw new Error('Expected exactly the complete six-file LLM inventory');
}

function validateArtifacts(
  directory,
  artifacts = renderArtifacts(),
  { root = ROOT, sources = false } = {},
) {
  assertComplete(artifacts);
  checkArtifacts(directory, artifacts);
  const manifest = require('../generate-llms-full').readManifest(root);
  for (const artifact of artifacts) {
    if (
      artifact.version === versions.current.name &&
      /SDK [34]\.x|protocol [23]\.x/i.test(artifact.content)
    )
      throw new Error(
        `${artifact.relativePath} uses a package semver range as a documentation generation label`,
      );
    if (artifact.version === versions.current.name) {
      const result = require('../check-release-pins').inspectGeneratedHeader(
        artifact.content,
        artifact.relativePath,
        manifest,
      );
      if (result.errors.length) throw new Error(result.errors.join('\n'));
    }
  }
  const { validateRealArtifacts } = require('../validate-llms-coverage');
  for (const version of Object.values(versions))
    validateRealArtifacts(version, { outputDir: directory, root });
  const result = require('../validate-internal-links').run({
    root,
    outputDir: directory,
    sources,
  });
  if (result.errors.length) throw new Error(result.errors.join('\n'));
}

module.exports = {
  ROOT,
  FORMATS,
  OUTPUTS,
  inventory,
  renderArtifacts,
  artifactPath,
  writeArtifacts,
  checkArtifacts,
  artifactHashes,
  assertComplete,
  validateArtifacts,
};
