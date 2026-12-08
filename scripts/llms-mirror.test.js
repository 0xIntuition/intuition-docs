'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const yaml = require('js-yaml');
const { OUTPUTS } = require('./lib/llms-artifacts');
const { INPUT_PATHS, isInput } = require('./lib/llms-inputs');
const {
  BRANCH,
  REPOSITORY,
  assertTrigger,
  assertProvenance,
  assertFiles,
  assertFresh,
  leaseArgs,
  decision,
  update,
} = require('./llms-mirror');
const source = 'a'.repeat(40);
const newer = 'b'.repeat(40);
const candidate = 'c'.repeat(40);
const inputs = 'd'.repeat(64);
const files = [{ filename: 'static/llms-medium.txt', status: 'modified' }];
const pr = {
  number: 42,
  user: { login: 'github-actions[bot]' },
  head: { sha: candidate, ref: BRANCH, repo: { full_name: REPOSITORY } },
  base: { ref: 'main' },
};
const identity = { name: 'GitHub Action', email: 'action@github.com' };
const commit = {
  sha: candidate,
  parents: [{ sha: source }],
  files,
  commit: {
    author: identity,
    committer: identity,
    message: `Mirror\n\nLLMS-Source: ${source}\nLLMS-Inputs: ${inputs}`,
  },
};
function copy(value) {
  return structuredClone(value);
}

test('workflow triggers cover authoritative and transitive inputs, exclude outputs and have one main-only concurrency group', () => {
  const workflow = yaml.load(
    fs.readFileSync(
      path.join(__dirname, '../.github/workflows/generate-llms-txt.yml'),
      'utf8',
    ),
  );
  assert.deepEqual(workflow.on.push.branches, ['main']);
  assert.deepEqual(workflow.on.push.paths, INPUT_PATHS);
  assert.equal(workflow.on.schedule, undefined);
  assert.equal(workflow.on.pull_request, undefined);
  assert.deepEqual(workflow.concurrency, {
    group: 'llms-mirror-main',
    'cancel-in-progress': false,
  });
  for (const file of [
    'scripts/lib/example-cards.js',
    'scripts/lib/new-helper.js',
    'plugins/markdown-export-plugin.cjs',
    'src/snippets/sdks.html',
    'docs/_data/removed.md',
    '_data_versioned_docs/version-v1/_category_.json',
    'redirects.config.js',
    'package-lock.json',
    'static/intuition-release.json',
  ])
    assert.equal(isInput(file), true, file);
  for (const output of OUTPUTS)
    assert.equal(isInput(output.repositoryPath), false);
  assert.equal(isInput('README.md'), false);
  const steps = workflow.jobs['generate-llms-txt'].steps;
  assert.match(steps[0].run, /test "\$TRIGGER_REF" = refs\/heads\/main/);
  assert.ok(!steps.some((step) => /pr merge|\|\| true/.test(step.run || '')));
  assert.deepEqual(workflow.permissions, {
    contents: 'write',
    'pull-requests': 'write',
  });
  const check = yaml.load(
    fs.readFileSync(
      path.join(__dirname, '../.github/workflows/check-links.yml'),
      'utf8',
    ),
  );
  const commands = check.jobs['validate-links'].steps
    .map((step) => step.run || '')
    .join('\n');
  assert.match(commands, /llms-mirror.js check-pr/);
  assert.match(commands, /validate-generated-llms/);
  assert.doesNotMatch(
    commands,
    /npm run validate-llms-coverage|npm run check-llms/,
  );
  const pkg = require('../package.json');
  const render = yaml.load(
    fs.readFileSync(path.join(__dirname, '../render.yaml'), 'utf8'),
  );
  assert.equal(pkg.scripts.build, 'node scripts/build-docs.js');
  assert.equal(
    pkg.scripts.deploy,
    'npm run build && docusaurus deploy --skip-build',
  );
  assert.equal(render.services[0].buildCommand, 'npm ci && npm run build');
});

test('off-main dispatch and stale writers are rejected; leases use the exact observed branch head', () => {
  assert.doesNotThrow(() =>
    assertTrigger('workflow_dispatch', 'refs/heads/main'),
  );
  assert.throws(
    () => assertTrigger('workflow_dispatch', 'refs/heads/feature'),
    /require/,
  );
  assert.throws(() => assertTrigger('schedule', 'refs/heads/main'), /require/);
  assert.throws(() => assertFresh(source, newer), /advanced/);
  assert.deepEqual(leaseArgs(candidate, 'HEAD'), [
    'push',
    `--force-with-lease=refs/heads/${BRANCH}:${candidate}`,
    'origin',
    `HEAD:refs/heads/${BRANCH}`,
  ]);
  assert.ok(leaseArgs('', 'HEAD')[1].endsWith(':'));
  assert.throws(() => leaseArgs('untrusted', 'HEAD'), /SHA/);
});

test('mirror provenance requires bot PR identity, exact files, sole source parent and fingerprint', () => {
  assert.deepEqual(assertProvenance(pr, files, commit), { source, inputs });
  for (const mutate of [
    (p) => {
      p.user.login = 'another-user';
    },
    (p) => {
      p.head.repo.full_name = 'attacker/fork';
    },
    (p) => {
      p.head.ref = 'similar-name';
    },
    (p) => {
      p.base.ref = 'develop';
    },
  ]) {
    const changed = copy(pr);
    mutate(changed);
    assert.throws(() => assertProvenance(changed, files, commit), /identity/);
  }
  assert.throws(
    () =>
      assertFiles([
        ...files,
        { filename: 'scripts/llms-mirror.js', status: 'modified' },
      ]),
    /only/,
  );
  assert.throws(
    () => assertFiles([{ ...files[0], status: 'removed' }]),
    /only/,
  );
  assert.doesNotThrow(() => assertFiles([{ ...files[0], status: 'added' }]));
  for (const mutate of [
    (c) => {
      c.parents.push({ sha: newer });
    },
    (c) => {
      c.commit.author.email = 'spoof@example.org';
    },
    (c) => {
      c.commit.message = `LLMS-Source: ${newer}\nLLMS-Inputs: ${inputs}`;
    },
    (c) => {
      c.commit.message = `LLMS-Source: ${source}`;
    },
  ]) {
    const changed = copy(commit);
    mutate(changed);
    assert.throws(() => assertProvenance(pr, files, changed));
  }
});

test('state decisions distinguish no-op, identical candidate, stale candidate and obsolete PR', () => {
  assert.equal(decision({ mainEqual: true }), 'noop');
  assert.equal(decision({ mainEqual: true, hasPr: true }), 'obsolete');
  assert.equal(
    decision({
      mainEqual: false,
      candidateEqual: true,
      candidateCurrent: true,
      hasPr: true,
    }),
    'unchanged',
  );
  assert.equal(
    decision({
      mainEqual: false,
      candidateEqual: true,
      candidateCurrent: true,
      hasPr: false,
    }),
    'create-pr',
  );
  assert.equal(
    decision({
      mainEqual: false,
      candidateEqual: true,
      candidateCurrent: false,
      hasPr: true,
    }),
    'update',
  );
});

function harness(
  t,
  {
    mainEqual = false,
    existing = false,
    candidateEqual = false,
    advanceAt = Infinity,
    leaseFailure = false,
    permissionFailure = false,
    legacy = false,
  } = {},
) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-mirror-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const artifacts = OUTPUTS.map((output) => ({
    ...output,
    content: output.relativePath + '\n',
  }));
  let mainReads = 0;
  let head = source;
  let branch = existing ? candidate : '';
  const writes = [];
  const legacyCommit = copy(commit);
  legacyCommit.commit.message = `Generated from documentation changes in commit ${source}`;
  const api = {
    main: () => (++mainReads >= advanceAt ? newer : source),
    branch: () => branch,
    fetch: () => {},
    commit: () =>
      legacy && !writes.some((args) => args.includes('commit'))
        ? legacyCommit
        : commit,
    files: () => files,
    api: (endpoint) => {
      if (endpoint.startsWith('pulls?')) return existing ? [pr] : [];
      throw new Error(`Unexpected API ${endpoint}`);
    },
    read: (sha, file) =>
      (sha === source && mainEqual) || (sha === candidate && candidateEqual)
        ? artifacts.find((output) => output.repositoryPath === file).content
        : null,
    run: (args) => {
      if (args[0] === 'rev-parse') return args[1] === 'HEAD' ? head : args[1];
      if (args[0] === 'status') return '';
      if (args[0] === 'diff') return 'static/llms-medium.txt';
      writes.push(args);
      if (args.includes('commit')) head = candidate;
      if (args[0] === 'push') {
        if (leaseFailure) throw new Error('lease rejected');
        branch = head;
      }
      return '';
    },
    gh: (args) => {
      writes.push(args);
      if (permissionFailure)
        throw new Error('Resource not accessible by integration');
      return 'https://github.com/0xIntuition/intuition-docs/pull/42';
    },
  };
  return {
    writes,
    run: () =>
      update({
        root,
        api,
        event: 'push',
        ref: 'refs/heads/main',
        generate: () => artifacts,
        validate: () => {},
        revision: () => inputs,
        working: () => inputs,
      }),
  };
}

test('repeated identical candidates and no-op runs perform no remote writes; obsolete PR is preserved with exact-head guidance', (t) => {
  for (const options of [
    { mainEqual: true },
    { existing: true, candidateEqual: true },
    { mainEqual: true, existing: true },
  ]) {
    const h = harness(t, options);
    const result = h.run();
    assert.ok(['noop', 'unchanged', 'obsolete'].includes(result.action));
    assert.deepEqual(h.writes, []);
  }
});

test('reversed completion and main advances at each publication boundary prevent delivery', (t) => {
  for (const advanceAt of [1, 2, 3, 4]) {
    const h = harness(t, { advanceAt });
    assert.throws(h.run, /advanced/);
    assert.ok(!h.writes.some((args) => args[0] === 'pr'));
    if (advanceAt <= 3) assert.ok(!h.writes.some((args) => args[0] === 'push'));
  }
});

test('lease and token failures are surfaced; successful delivery does not request merge or approval', (t) => {
  assert.throws(harness(t, { leaseFailure: true }).run, /lease rejected/);
  assert.throws(harness(t, { permissionFailure: true }).run, /not accessible/);
  const h = harness(t);
  assert.equal(h.run().action, 'update');
  assert.ok(
    h.writes.some(
      (args) => args[0] === 'push' && args[1].startsWith('--force-with-lease='),
    ),
  );
  assert.ok(h.writes.some((args) => args[0] === 'pr' && args[1] === 'create'));
  assert.ok(
    !h.writes.some(
      (args) => args.includes('merge') || args.includes('approve'),
    ),
  );
});

test('PR checks distinguish source changes from verified mirrors, and reject stale inputs, bytes, heads and denied reads', () => {
  const { checkPullRequest } = require('./llms-mirror');
  const artifacts = OUTPUTS.map((output) => ({
    ...output,
    content: output.relativePath,
  }));
  const make = () => ({
    api: {
      api: () => ({ ...pr, state: 'open' }),
      files: () => files,
      commit: () => commit,
      main: () => source,
      fetch: () => {},
      read: (sha, file) =>
        artifacts.find((output) => output.repositoryPath === file).content,
    },
    generate: () => artifacts,
    revision: () => inputs,
    working: () => inputs,
  });
  assert.equal(checkPullRequest(42, make()).mirror, true);
  const ordinary = make();
  ordinary.api.api = () => ({ head: { ref: 'feature/source' } });
  ordinary.api.files = () => [
    { filename: 'docs/_data/new.md', status: 'added' },
  ];
  assert.deepEqual(checkPullRequest(42, ordinary), { mirror: false });
  for (const mutate of [
    (options) => {
      options.revision = () => 'e'.repeat(64);
    },
    (options) => {
      options.working = () => 'e'.repeat(64);
    },
    (options) => {
      options.api.read = () => null;
    },
    (options) => {
      options.api.read = () => 'body drift';
    },
    (options) => {
      let calls = 0;
      options.api.api = () =>
        ++calls === 1 ? pr : { ...pr, head: { ...pr.head, sha: newer } };
    },
    (options) => {
      options.api.api = () => {
        throw new Error('Resource not accessible by integration');
      };
    },
  ]) {
    const options = make();
    mutate(options);
    assert.throws(() => checkPullRequest(42, options));
  }
  const closed = make();
  closed.api.api = () => ({ ...pr, state: 'closed' });
  assert.throws(
    () => checkPullRequest(42, { ...closed, requireMirror: true }),
    /open PR/,
  );
});

test('identical legacy candidate is upgraded to current provenance before merge verification', (t) => {
  const h = harness(t, { existing: true, candidateEqual: true, legacy: true });
  assert.equal(h.run().action, 'update');
  assert.ok(h.writes.some((args) => args.includes('commit')));
  assert.ok(h.writes.some((args) => args[0] === 'pr' && args[1] === 'edit'));
});
