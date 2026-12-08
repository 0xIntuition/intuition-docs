'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { ROOT, OUTPUTS } = require('./llms-artifacts');

// Deliberately broad: includes transitive config loads, native exports and
// validation contracts as well as serialized content. Kept in sync with the
// workflow by a test, so a newly added helper cannot silently escape refresh.
const INPUT_PATHS = Object.freeze([
  'docs/**',
  '_data_versioned_docs/**',
  '_data_versioned_sidebars/**',
  '_data_versions.json',
  'scripts/**',
  'plugins/**',
  'src/**',
  '*.js',
  '*.cjs',
  '*.json',
  '*.yml',
  '*.yaml',
  '.github/workflows/**',
  'static/intuition-release.json',
  'patches/**',
]);
function isInput(file) {
  return (
    !OUTPUTS.some((output) => output.repositoryPath === file) &&
    INPUT_PATHS.some((pattern) => {
      if (pattern.endsWith('/**')) return file.startsWith(pattern.slice(0, -2));
      if (pattern.startsWith('*.'))
        return !file.includes('/') && file.endsWith(pattern.slice(1));
      return pattern === file;
    })
  );
}
function git(args, { root = ROOT, ...options } = {}) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    ...options,
  }).trimEnd();
}
function fingerprint(entries) {
  return createHash('sha256').update(entries.sort().join('\n')).digest('hex');
}
function revisionFingerprint(revision, root = ROOT) {
  const entries = git(['ls-tree', '-r', '-z', revision], { root })
    .split('\0')
    .filter(Boolean);
  return fingerprint(
    entries.flatMap((entry) => {
      const [metadata, file] = entry.split('\t');
      return isInput(file) ? [`${file}\0${metadata}`] : [];
    }),
  );
}
function workingFingerprint(root = ROOT) {
  const files = git(
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { root },
  )
    .split('\0')
    .filter(isInput);
  return fingerprint(
    [...new Set(files)].map((file) => {
      const full = path.join(root, file);
      if (!fs.existsSync(full)) return `${file}\0missing`;
      const stat = fs.lstatSync(full);
      const data = stat.isSymbolicLink()
        ? Buffer.from(fs.readlinkSync(full))
        : fs.readFileSync(full);
      const blob = createHash('sha1')
        .update(`blob ${data.length}\0`)
        .update(data)
        .digest('hex');
      const mode = stat.isSymbolicLink()
        ? '120000'
        : stat.mode & 0o111
          ? '100755'
          : '100644';
      return `${file}\0${mode} blob ${blob}`;
    }),
  );
}
module.exports = {
  INPUT_PATHS,
  isInput,
  git,
  revisionFingerprint,
  workingFingerprint,
};
