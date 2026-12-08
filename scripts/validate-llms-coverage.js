#!/usr/bin/env node
'use strict';

// Validate each configured bundle independently, including its curated index,
// authored-page directory, metadata headers, and page Source boundaries.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { versions } = require('../docs-versions.config');
const {
  BASE_URL,
  getEligibleSections,
  getLastUpdatedMap,
  INDEX_DIRECTORY_INTRO,
  readCuratedIndexSource,
  markdownDocLinks,
  generateHeader,
  selectedVersions,
} = require('./generate-llms-full');

const { readDocs } = require('./lib/docs-tree');
const ROOT = path.resolve(__dirname, '..');
const STATIC_DIR = path.join(ROOT, versions.current.llmsDir);
const INDEX_DIRECTORY_MARKER = `\n${INDEX_DIRECTORY_INTRO}\n\n`;

function sorted(values) {
  return [...values].sort();
}

function sourceRoute(url) {
  const parsed = new URL(url);
  if (parsed.origin !== BASE_URL || parsed.search || parsed.hash) {
    throw new Error(`Invalid page Source URL: ${url}`);
  }
  return parsed.pathname;
}

function stripFencedCode(content) {
  let fence = null;
  return content
    .split('\n')
    .map((line) => {
      const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
      if (fence) {
        if (
          marker &&
          marker[1][0] === fence[0] &&
          marker[1].length >= fence.length &&
          !line.slice(marker[0].length).trim()
        )
          fence = null;
        return '';
      }
      if (marker) {
        fence = marker[1];
        return '';
      }
      return line;
    })
    .join('\n');
}

function extractFullRoutes(content) {
  // Only the generator-owned page header counts: a Source line inside body
  // content or a code fence is not a section source.
  return [
    ...stripFencedCode(content).matchAll(/^# [^\n]+\n\nSource: (\S+)\s*$/gm),
  ].map((match) => sourceRoute(match[1]));
}

function extractMediumRoutes(content) {
  return [...content.matchAll(/^source: "([^"\n]+)"\s*$/gm)].map((match) =>
    sourceRoute(match[1]),
  );
}

function extractIndexDirectory(content) {
  const markerIndex = content.lastIndexOf(INDEX_DIRECTORY_MARKER);
  if (markerIndex === -1) {
    throw new Error(
      'llms.txt is missing the generator-owned Optional directory marker',
    );
  }
  return content.slice(markerIndex + INDEX_DIRECTORY_MARKER.length);
}

function extractIndexRoutes(content) {
  return [
    ...extractIndexDirectory(content).matchAll(
      /^- \[[^\]\n]+\]\(([^)\s]+)\)\s*$/gm,
    ),
  ].map((match) => {
    const url = new URL(match[1]);
    if (url.origin !== BASE_URL || !url.pathname.endsWith('.md'))
      throw new Error(
        `Expected a canonical Markdown directory URL: ${match[1]}`,
      );
    return url.pathname.slice(0, -3);
  });
}

function findDuplicates(routes) {
  const seen = new Set();
  const duplicates = new Set();
  for (const route of routes) {
    if (seen.has(route)) duplicates.add(route);
    seen.add(route);
  }
  return sorted(duplicates);
}

function compareRouteSets(label, expectedRoutes, actualRoutes) {
  const expected = new Set(expectedRoutes);
  const actual = new Set(actualRoutes);
  const missing = sorted([...expected].filter((route) => !actual.has(route)));
  const extra = sorted([...actual].filter((route) => !expected.has(route)));
  const duplicates = findDuplicates(actualRoutes);
  if (missing.length || extra.length || duplicates.length) {
    const details = [
      `${label}: ${missing.length} missing, ${extra.length} extra, ${duplicates.length} duplicate`,
    ];
    if (missing.length) details.push(`missing: ${missing.join(', ')}`);
    if (extra.length) details.push(`extra: ${extra.join(', ')}`);
    if (duplicates.length) details.push(`duplicate: ${duplicates.join(', ')}`);
    throw new Error(details.join('\n'));
  }
  return { expected: expected.size, actual: actual.size };
}

function runOmissionFixture(version) {
  const fixturePath = path.join(
    __dirname,
    '__fixtures__',
    'llms-coverage',
    `directory-with-omission.${version.name}.md`,
  );
  const fixture = fs.readFileSync(fixturePath, 'utf8');
  const expected = [
    `${version.routeBase}/fixture/included`,
    `${version.routeBase}/fixture/intentionally-omitted`,
  ];
  compareRouteSets(
    `${version.label} omission fixture`,
    expected,
    extractIndexRoutes(markdownDocLinks(fixture, new Set(expected))),
  );
}

function proveOmissionFixtureFails(version) {
  const result = spawnSync(
    process.execPath,
    [__filename, '--self-test-omission', '--version', version.name],
    {
      cwd: ROOT,
      encoding: 'utf8',
    },
  );
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  const missing = `${version.routeBase}/fixture/intentionally-omitted`;
  if (result.status !== 1 || !output.includes(`missing: ${missing}`)) {
    throw new Error(
      `${version.label} omission self-test failed for the wrong reason (exit ${result.status}):\n${output}`,
    );
  }
  console.log(
    `✅ ${version.label} omission self-test captured expected failure (exit 1): ${missing}`,
  );
}

function extractCuratedTargets(curated) {
  return [...curated.matchAll(/\]\(<?((?:https?:\/\/|\/)[^)>\s]+)>?\)/g)]
    .map((match) => new URL(match[1], BASE_URL))
    .filter((url) => url.origin === BASE_URL)
    .map((url) => url.pathname);
}

function validateCuratedLinks(
  curated,
  curatedTargets,
  { outputDir = STATIC_DIR, root = ROOT } = {},
) {
  // Use the canonical validator for authored routes and redirects.
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-curated-links-'));
  try {
    const tempFile = path.join(tempDir, 'llms-curated.txt');
    fs.writeFileSync(tempFile, curated, 'utf8');
    const result = require('./validate-internal-links').run({
      root,
      outputDir,
      files: [tempFile],
    });
    if (result.errors.length)
      throw new Error(
        `curated link validation failed:\n${result.errors.join('\n')}`,
      );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
  // The link validator resolves /docs content, redirects, indexes and assets.
  // Discovery files and static assets outside /docs need a filesystem check.
  const staticTargets = curatedTargets.filter(
    (target) =>
      target !== versions.current.routeBase &&
      target !== versions.current.routeBase + '.md' &&
      !target.startsWith(versions.current.routeBase + '/'),
  );
  const missing = staticTargets.filter((target) => {
    const { OUTPUTS } = require('./lib/llms-artifacts');
    const directory = OUTPUTS.some(
      (output) => target === '/' + output.relativePath,
    )
      ? outputDir
      : path.join(root, 'static');
    const file = path.resolve(directory, target.replace(/^\/+/, ''));
    return (
      !file.startsWith(`${directory}${path.sep}`) ||
      !fs.existsSync(file) ||
      !fs.statSync(file).isFile()
    );
  });
  if (missing.length)
    throw new Error(
      `curated index links to missing static artifacts: ${missing.join(', ')}`,
    );
  console.log(
    `✅ Curated links: ${curatedTargets.length}/${curatedTargets.length} same-origin targets resolve`,
  );
}

function validateCuratedAreaCoverage(sections, curatedRoutes) {
  const areaByRoute = new Map(
    sections.map((section) => {
      const parts = section.relativePath.split('/');
      return [section.route, parts.length > 1 ? parts[0] : null];
    }),
  );
  const expected = new Set([...areaByRoute.values()].filter(Boolean));
  const actual = new Set(
    curatedRoutes.map((route) => areaByRoute.get(route)).filter(Boolean),
  );
  const missing = sorted([...expected].filter((area) => !actual.has(area)));
  if (missing.length)
    throw new Error(
      `curated index misses top-level docs areas: ${missing.join(', ')}`,
    );
  return { expected: expected.size, actual: actual.size };
}

function validateHeader(content, version, format) {
  const expected = generateHeader(version, format).trimEnd();
  if (!content.startsWith(`${expected}\n`)) {
    throw new Error(
      `${version.label} ${format} header differs from the required version, scope, and Other versions lines`,
    );
  }
  if (expected.split('\n').length > 10)
    throw new Error('Version header exceeds ten lines');
}

function validateSourceIsolation(routes, version) {
  const v1Base = versions.v1.routeBase;
  const isV1 = (route) => route === v1Base || route.startsWith(`${v1Base}/`);
  const invalid = routes.filter((route) =>
    version.name === 'v1' ? !isV1(route) : isV1(route),
  );
  if (invalid.length)
    throw new Error(
      `${version.label} page Source URLs cross version boundaries: ${invalid.join(', ')}`,
    );
}

function validateFrozenTimestamps(content, sections) {
  const datesByRoute = new Map();
  for (const block of content.matchAll(/^---\n([\s\S]*?)\n---$/gm)) {
    const source = block[1].match(/^source: "([^"\n]+)"$/m);
    const date = block[1].match(/^last_updated: "([^"\n]+)"$/m);
    if (source) datesByRoute.set(sourceRoute(source[1]), date?.[1]);
  }
  for (const section of sections) {
    if (datesByRoute.get(section.route) !== section.lastUpdated) {
      throw new Error(
        `V1 last_updated differs from frozen source history: ${section.route}`,
      );
    }
  }
}

function validateRealArtifacts(
  version,
  { outputDir = STATIC_DIR, root = ROOT } = {},
) {
  const sections = getEligibleSections(version, { rootDir: root });
  if (!sections.length)
    throw new Error(`No authored pages found for ${version.label}`);
  if (version.name === 'v1') {
    console.log(
      `✅ V1 provenance: ${getLastUpdatedMap(version).size} source-file timestamps, ${sections.length} served pages (hidden sources excluded)`,
    );
  }
  const expectedRoutes = sections.map((section) => section.route);
  const duplicates = findDuplicates(expectedRoutes);
  if (duplicates.length)
    throw new Error(
      `generator emitted duplicate eligible routes: ${duplicates.join(', ')}`,
    );
  const read = (name) =>
    fs.readFileSync(
      path.join(outputDir, version.llmsDir.replace(/^static\/?/, ''), name),
      'utf8',
    );
  const full = read('llms-full.txt');
  const medium = read('llms-medium.txt');
  const index = read('llms.txt');
  for (const [format, content] of [
    ['full', full],
    ['medium', medium],
    ['index', index],
  ]) {
    validateHeader(content, version, format);
  }
  const fullRoutes = extractFullRoutes(full);
  const mediumRoutes = extractMediumRoutes(medium);
  validateSourceIsolation(fullRoutes, version);
  validateSourceIsolation(mediumRoutes, version);
  if (version.name === 'v1') validateFrozenTimestamps(medium, sections);
  for (const [label, routes] of [
    ['llms-full.txt', fullRoutes],
    ['llms-medium.txt', mediumRoutes],
    ['llms.txt Optional directory', extractIndexRoutes(index)],
  ]) {
    const totals = compareRouteSets(
      `${version.label} ${label}`,
      expectedRoutes,
      routes,
    );
    console.log(
      `✅ ${version.label} ${label}: ${totals.actual}/${totals.expected} routes (0 missing, 0 extra)`,
    );
  }
  const docRoutes = new Set(
    Object.values(versions).flatMap((entry) =>
      readDocs(root, entry).map((doc) => doc.route),
    ),
  );
  const curated = markdownDocLinks(readCuratedIndexSource(version), docRoutes);
  if (!index.startsWith(`${curated}${INDEX_DIRECTORY_MARKER}`)) {
    throw new Error(
      `llms.txt curated prefix differs from ${version.llmsIndexSource}`,
    );
  }
  const targets = extractCuratedTargets(curated);
  const isExport = (target) =>
    target.endsWith('.md') && docRoutes.has(target.slice(0, -3));
  const routes = targets.filter(isExport).map((target) => target.slice(0, -3));
  if (targets.some((target) => docRoutes.has(target.replace(/\/$/, ''))))
    throw new Error('Curated index contains an HTML document destination');
  validateCuratedLinks(curated, targets, { outputDir, root });
  const areas = validateCuratedAreaCoverage(sections, routes);
  console.log(
    `✅ ${version.label} curated area coverage: ${areas.actual}/${areas.expected} top-level docs areas`,
  );
}

function main() {
  const args = process.argv.slice(2);
  const selected = selectedVersions(args);
  const directoryFlag = args.indexOf('--output-dir');
  if (
    directoryFlag >= 0 &&
    (!args[directoryFlag + 1] || args[directoryFlag + 1].startsWith('--'))
  )
    throw new Error('--output-dir requires a directory');
  const outputDir =
    directoryFlag >= 0 ? path.resolve(args[directoryFlag + 1]) : STATIC_DIR;
  for (const version of selected) {
    if (process.argv.includes('--self-test-omission')) {
      runOmissionFixture(version);
      throw new Error('omission self-test unexpectedly passed');
    }
    proveOmissionFixtureFails(version);
    validateRealArtifacts(version, { outputDir });
  }
  console.log('✅ llms coverage validation passed');
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`❌ ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = {
  validateRealArtifacts,
  compareRouteSets,
  extractFullRoutes,
  extractMediumRoutes,
  extractIndexRoutes,
  extractCuratedTargets,
  validateCuratedAreaCoverage,
  validateHeader,
  validateSourceIsolation,
  validateFrozenTimestamps,
  runOmissionFixture,
  proveOmissionFixtureFails,
};
