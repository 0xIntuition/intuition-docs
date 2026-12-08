'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { versions } = require('../docs-versions.config');
const {
  BASE_URL,
  parseSections,
  cleanContent,
  buildDocRouteMaps,
  generateFullTxt,
  generateMediumTxt,
} = require('./generate-llms-full');
const {
  ROOT,
  OUTPUTS,
  inventory,
  renderArtifacts,
  writeArtifacts,
  checkArtifacts,
  artifactHashes,
  assertComplete,
} = require('./lib/llms-artifacts');
const { readDocs } = require('./lib/docs-tree');
const { run: checkLinks } = require('./validate-internal-links');
const { run: buildDocs, publishArtifacts } = require('./build-docs');
const {
  revisionFingerprint,
  workingFingerprint,
} = require('./lib/llms-inputs');
function temporary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-lifecycle-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function write(root, file, content) {
  const destination = path.join(root, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, content);
}
const tiny = OUTPUTS.map((output) => ({
  ...output,
  content: `${output.version} ${output.format}\n`,
}));

test('one inventory covers exactly the six stable routes independently of navigation default', () => {
  assert.equal(versions.v1.isDefault, true);
  assert.deepEqual(
    OUTPUTS.map((output) => '/' + output.relativePath),
    [
      '/llms.txt',
      '/llms-medium.txt',
      '/llms-full.txt',
      '/docs/v1/llms.txt',
      '/docs/v1/llms-medium.txt',
      '/docs/v1/llms-full.txt',
    ],
  );
  assert.equal(inventory([versions.v1]).length, 3);
  assert.equal(inventory(Object.values(versions), ['medium']).length, 2);
  assert.throws(() => assertComplete(tiny.slice(1)), /six-file/);
  assert.throws(() => assertComplete([...tiny, tiny[0]]), /six-file/);
});

test('non-writing checks catch missing outputs and body drift; final artifacts must equal staging', (t) => {
  const stage = temporary(t);
  const built = temporary(t);
  writeArtifacts(stage, tiny);
  const initial = artifactHashes(tiny);
  checkArtifacts(stage, tiny);
  for (const output of tiny) {
    const file = path.join(stage, output.relativePath);
    fs.appendFileSync(file, 'stale prose');
    const before = fs.readFileSync(file);
    assert.throws(() => checkArtifacts(stage, tiny), /Stale/);
    assert.deepEqual(fs.readFileSync(file), before);
    assert.throws(() => publishArtifacts(stage, built, tiny), /Stale/);
    fs.unlinkSync(file);
    assert.throws(() => checkArtifacts(stage, tiny), /Missing/);
    assert.equal(fs.existsSync(file), false);
    writeArtifacts(stage, tiny);
  }
  publishArtifacts(stage, built, tiny);
  checkArtifacts(built, tiny);
  assert.deepEqual(artifactHashes(tiny), initial);
  fs.appendFileSync(path.join(built, tiny[0].relativePath), 'wrong revision');
  assert.throws(() => checkArtifacts(built, tiny), /Stale/);
  fs.unlinkSync(path.join(built, tiny[0].relativePath));
  fs.symlinkSync(
    path.join(stage, tiny[0].relativePath),
    path.join(built, tiny[0].relativePath),
  );
  assert.throws(() => publishArtifacts(stage, built, tiny), /Symlink/);
});

test('V1 real bundle and bare source-relative regressions are fixed in shared page serialization', () => {
  const sections = parseSections('v1');
  for (const file of ['index.md', 'resources/index.mdx']) {
    const section = sections.find((entry) => entry.relativePath === file);
    assert.ok(section.contentFull.includes(`${BASE_URL}/docs/v1/llms.txt`));
    assert.ok(
      section.contentFull.includes(`${BASE_URL}/docs/v1/llms-full.txt`),
    );
    assert.doesNotMatch(
      section.contentFull,
      /\]\(https:\/\/www\.docs\.intuition\.systems\/llms(?:-full)?\.txt\)/,
    );
  }
  const overview = sections.find(
    (entry) => entry.relativePath === 'intuition-node/overview.md',
  );
  for (const slug of ['rust-backend', 'local-setup', 'kubernetes'])
    assert.ok(
      overview.contentFull.includes(
        `${BASE_URL}/docs/v1/intuition-node/${slug}`,
      ),
    );
});

test('source resolution respects IDs, slugs, nested paths, suffixes and intentional version links; code/assets survive', (t) => {
  const root = temporary(t);
  write(
    root,
    `${versions.v1.docsDir}/nested/origin.md`,
    '---\ntitle: Origin\n---\n',
  );
  write(
    root,
    `${versions.v1.docsDir}/nested/target.mdx`,
    '---\ntitle: Target\nid: custom\nslug: /renamed\n---\n',
  );
  write(
    root,
    `${versions.v1.docsDir}/nested/source-name.md`,
    '---\ntitle: ID\nid: identity-route\n---\n',
  );
  write(root, `${versions.current.docsDir}/index.md`, '---\ntitle: V2\n---\n');
  const records = readDocs(root, versions.v1);
  const sourceFile = path.join(root, versions.v1.docsDir, 'nested/origin.md');
  const routeMaps = buildDocRouteMaps(records, versions.v1, root);
  const code = '```md\n[Code](target.mdx?q=1#x)\n[Code](/llms.txt)\n```';
  const body = `[Bare](target.mdx?q=1#x) [Nested](../nested/target.mdx#z)\n[Ref][target]\n[target]: target.mdx?q=1#ref\n[Local](/llms.txt#x) [V2 index](/llms.txt) [Explicit](${BASE_URL}/llms.txt)\n![Asset](/img/logo.png)\n\`[Literal](target.mdx)\`\n${code}`;
  const output = cleanContent(
    body +
      '\n[ID](source-name.md?mode=1#id) [Home](/docs) [Other version](/docs#intro)',
    'Origin',
    {
      version: 'v1',
      sourceFile,
      pageUrl: `${BASE_URL}/docs/v1/nested/origin`,
      routeMaps,
    },
  );
  for (const suffix of ['?q=1#x', '#z', '?q=1#ref'])
    assert.ok(output.includes(`${BASE_URL}/docs/v1/renamed${suffix}`));
  assert.ok(output.includes(`[Local](${BASE_URL}/docs/v1/llms.txt#x)`));
  assert.ok(output.includes(`[V2 index](${BASE_URL}/llms.txt)`));
  assert.ok(output.includes(`[Explicit](${BASE_URL}/llms.txt)`));
  assert.ok(output.includes(`![Asset](${BASE_URL}/img/logo.png)`));
  assert.ok(output.includes(code));
  assert.ok(output.includes('`[Literal](target.mdx)`'));
  assert.ok(
    output.includes(`${BASE_URL}/docs/v1/nested/identity-route?mode=1#id`),
  );
  assert.ok(output.includes(`[Home (V2)](${BASE_URL}/docs)`));
  assert.ok(output.includes(`${BASE_URL}/docs#intro`));
});

test('authored V2 dates survive history-free inputs; V1 always retains frozen provenance', (t) => {
  const root = temporary(t);
  write(
    root,
    `${versions.current.docsDir}/index.md`,
    '---\ntitle: V2 sentinel\nlast_updated: "2026-10-03"\n---\nV2 body sentinel',
  );
  write(
    root,
    `${versions.v1.docsDir}/index.md`,
    '---\ntitle: V1 sentinel\nlast_updated: "2099-01-01"\n---\nV1 body sentinel',
  );
  const v2 = parseSections('current', { rootDir: root });
  const v1 = parseSections('v1', { rootDir: root });
  assert.equal(v2[0].lastUpdated, '2026-10-03');
  assert.equal(
    v1[0].lastUpdated,
    require('./llms-v1-last-updated.json')['index.md'],
  );
  for (const format of [generateFullTxt, generateMediumTxt]) {
    assert.match(format(v1, versions.v1), /V1 body sentinel/);
    assert.doesNotMatch(format(v1, versions.v1), /V2 body sentinel/);
    assert.match(format(v2, versions.current), /V2 body sentinel/);
    assert.doesNotMatch(format(v2, versions.current), /V1 body sentinel/);
  }
  write(
    root,
    `${versions.current.docsDir}/index.md`,
    '---\ntitle: V2\n---\nNo authored date',
  );
  assert.equal(parseSections('current', { rootDir: root })[0].lastUpdated, '');
});

test('all six renders repeat in separate processes without reading Git history', () => {
  const program = `const cp=require('node:child_process'); cp.execFileSync=()=>{throw Error('history access forbidden')}; const a=require('./scripts/lib/llms-artifacts'); process.stdout.write(JSON.stringify(a.artifactHashes(a.renderArtifacts())));`;
  const run = () =>
    execFileSync(process.execPath, ['-e', program], {
      cwd: ROOT,
      encoding: 'utf8',
    });
  const first = run();
  assert.equal(first, run());
  assert.equal(Object.keys(JSON.parse(first)).length, 6);
});

test('source-only added/removed routes validate against staging even with missing or stale mirrors', (t) => {
  const root = temporary(t);
  const stage = temporary(t);
  write(root, `${versions.current.docsDir}/new.md`, 'New V2 page');
  write(root, 'static/llms-full.txt', '[Old](/docs/removed)');
  const artifacts = tiny.map((output) => ({
    ...output,
    content: `[New](${BASE_URL}/docs/new.md)`,
  }));
  writeArtifacts(stage, artifacts);
  assert.deepEqual(checkLinks({ root, outputDir: stage }).errors, []);
  fs.unlinkSync(path.join(root, versions.current.docsDir, 'new.md'));
  assert.ok(checkLinks({ root, outputDir: stage }).errors.length);
  writeArtifacts(stage, tiny);
  assert.deepEqual(checkLinks({ root, outputDir: stage }).errors, []);
});

test('CLI rejects ambiguous flags before writing and check reports changed bytes without rewriting', (t) => {
  const dir = temporary(t);
  const cli = path.join(ROOT, 'scripts/generate-llms-full.js');
  for (const args of [
    ['--version', 'v1', '--version', 'current'],
    ['--output-dir'],
    ['--full-only', '--medium-only'],
  ]) {
    const result = spawnSync(
      process.execPath,
      [cli, '--output-dir', dir, ...args],
      { cwd: ROOT, encoding: 'utf8' },
    );
    assert.equal(result.status, 1);
    assert.deepEqual(fs.readdirSync(dir), []);
  }
  const artifacts = renderArtifacts({
    selected: [versions.current],
    formats: ['medium'],
  });
  writeArtifacts(dir, artifacts);
  const file = path.join(dir, 'llms-medium.txt');
  fs.appendFileSync(file, 'body drift');
  const before = fs.readFileSync(file);
  const result = spawnSync(
    process.execPath,
    [
      cli,
      '--version',
      'current',
      '--medium-only',
      '--check',
      '--output-dir',
      dir,
    ],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Stale: llms-medium.txt/);
  assert.deepEqual(fs.readFileSync(file), before);
});

test('input fingerprint includes filesystem edits but excludes the six mirrors and Git history', (t) => {
  const root = temporary(t);
  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  write(root, 'scripts/helper.js', 'one');
  write(root, 'static/llms.txt', 'mirror');
  git('add', '.');
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.org',
    'commit',
    '-qm',
    'fixture',
  );
  assert.equal(workingFingerprint(root), revisionFingerprint('HEAD', root));
  const before = workingFingerprint(root);
  write(root, 'static/llms.txt', 'another mirror');
  assert.equal(workingFingerprint(root), before);
  write(root, 'scripts/helper.js', 'two');
  assert.notEqual(workingFingerprint(root), before);
});

test('build owns all six published bytes despite missing/stale mirrors and discards failed or changed-input builds', (t) => {
  const root = temporary(t);
  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  write(root, 'docs/source.md', 'source commit');
  git('add', '.');
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.org',
    'commit',
    '-qm',
    'fixture',
  );
  write(root, 'static/llms.txt', 'stale committed mirror');
  const oldEnv = process.env.LLMS_STATIC_DIR;
  let stage;
  const options = {
    root,
    generate: () => tiny,
    validate: (directory) => {
      stage = directory;
      checkArtifacts(directory, tiny);
    },
    build: () => {
      assert.equal(process.env.LLMS_STATIC_DIR, stage);
      write(root, 'build/docs.md', 'native Markdown');
      write(root, 'build/llms.txt', 'cached stale output');
    },
    verifyBuild: () => ({ errors: [] }),
  };
  const result = buildDocs(options);
  assert.equal(result.source, git('rev-parse', 'HEAD'));
  checkArtifacts(path.join(root, 'build'), tiny);
  assert.deepEqual(
    JSON.parse(fs.readFileSync(path.join(root, 'build/llms-build.json')))
      .outputs,
    artifactHashes(tiny),
  );
  assert.equal(fs.existsSync(stage), false);
  assert.equal(process.env.LLMS_STATIC_DIR, oldEnv);
  for (const build of [
    () => {
      throw new Error('native build failed');
    },
    () => {
      options.build();
      fs.unlinkSync(path.join(stage, tiny[0].relativePath));
    },
    () => {
      options.build();
      fs.appendFileSync(path.join(stage, tiny[0].relativePath), 'stale');
    },
    () => {
      options.build();
      write(root, 'docs/source.md', 'changed mid-build');
    },
  ]) {
    write(root, 'docs/source.md', 'source commit');
    assert.throws(() => buildDocs({ ...options, build }));
    assert.equal(fs.existsSync(path.join(root, 'build')), false);
    assert.equal(fs.existsSync(stage), false);
  }
  write(root, 'docs/source.md', 'source commit');
  assert.throws(
    () =>
      buildDocs({
        ...options,
        verifyBuild: () => ({ errors: ['missing native Markdown route'] }),
      }),
    /native Markdown/,
  );
  assert.equal(fs.existsSync(path.join(root, 'build')), false);
});

test('angle-delimited prose destinations preserve canonical routes, suffixes and optional titles', () => {
  const records = readDocs(ROOT, versions.v1);
  const context = {
    version: 'v1',
    sourceFile: path.join(
      ROOT,
      versions.v1.docsDir,
      'intuition-node/overview.md',
    ),
    pageUrl: `${BASE_URL}/docs/v1/intuition-node/overview`,
    routeMaps: buildDocRouteMaps(records, versions.v1),
  };
  for (const suffix of ['', '#run', '?mode=x#toc']) {
    for (const href of [
      `<local-setup.md${suffix}>`,
      `<./local-setup.md${suffix}>`,
      `local-setup.md${suffix}`,
    ]) {
      for (const title of ['', ' "Setup title"', " 'Setup title'"]) {
        const result = cleanContent(`[Setup](${href}${title})`, '', context);
        assert.equal(
          result,
          `[Setup](${BASE_URL}/docs/v1/intuition-node/local-setup${suffix}${title})`,
        );
      }
    }
  }
});

test('visible V2 intent survives inline code and references independently of definition keys', () => {
  const suffix = '?mode=x#toc';
  for (const body of [
    '[`V2` full](/llms-full.txt' + suffix + ')',
    '[V2 Full][full]\n\n[full]: /llms-full.txt' + suffix,
    '[`V2` Full][neutral]\n\n[neutral]: /llms-full.txt' + suffix,
    '[Local Full][shared] and [V2 Full][shared]\n\n[shared]: /llms-full.txt' +
      suffix,
    '[V2 Full][]\n\n[V2 Full]: /llms-full.txt' + suffix,
    '[V2 Full]\n\n[V2 Full]: /llms-full.txt' + suffix,
  ]) {
    const result = cleanContent(body, '', { version: 'v1' });
    assert.ok(result.includes(`${BASE_URL}/llms-full.txt${suffix}`), result);
    assert.ok(!result.includes('/docs/v1/llms-full.txt'), result);
    if (body.includes('`V2`')) assert.ok(result.includes('`V2`'));
  }
  const reverse = cleanContent(
    '[Local Full][V2-full]\n\n[V2-full]: /llms-full.txt' + suffix,
    '',
    { version: 'v1' },
  );
  assert.ok(reverse.includes(`${BASE_URL}/docs/v1/llms-full.txt${suffix}`));
});

test('V1 full protects complete same-marker fences with longer closers; medium removes them completely', () => {
  for (const marker of ['`', '~']) {
    for (const extra of [0, 1, 3]) {
      const block = `${marker.repeat(3)}md\nimport literal from 'example';\n[Sample](/llms.txt)\n[Source](local-setup.md#run)\n${marker.repeat(3 + extra)}`;
      const body = `Before.\n\n${block}\n\nAfter.`;
      assert.equal(cleanContent(body, '', { version: 'v1' }), body);
      const medium = cleanContent(body, '', {
        version: 'v1',
        stripCodeBlocks: true,
      });
      assert.equal(medium, 'Before.\n\nAfter.');
      assert.ok(
        !generateMediumTxt(
          [
            {
              title: 'Example',
              url: `${BASE_URL}/docs/v1/example`,
              contentMedium: medium,
            },
          ],
          versions.v1,
        ).includes('import literal'),
      );
    }
  }
});
