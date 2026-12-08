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
  parsePushStatus,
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
    '--porcelain',
    `--force-with-lease=refs/heads/${BRANCH}:${candidate}`,
    'origin',
    `HEAD:refs/heads/${BRANCH}`,
  ]);
  assert.ok(leaseArgs('', 'HEAD')[2].endsWith(':'));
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

// Stateful remote model: a successful branch push survives a later delivery
// failure and the next invocation, as it does on GitHub.
function harness(_t, options = {}) {
  const artifacts = OUTPUTS.map((output) => ({
    ...output,
    content: output.relativePath + '\n',
  }));
  const state = {
    main: source,
    branch: options.existing ? candidate : '',
    hasPr: Boolean(options.existing),
    failures: options.permissionFailure ? Infinity : options.failures || 0,
    writes: [],
    staged: [],
    commits: new Map([[candidate, copy(commit)]]),
    equal: new Set(options.candidateEqual ? [candidate] : []),
    equalMains: new Set(options.mainEqual ? [source] : []),
    attempts: 0,
  };
  if (options.newMainEqual) state.equalMains.add(newer);
  if (options.legacy)
    state.commits.get(candidate).commit.message =
      `Generated from documentation changes in commit ${source}`;
  const revision = (sha) =>
    sha === newer && options.changedInputs !== false ? 'f'.repeat(64) : inputs;
  const run = () => {
    const invocationSource = state.main;
    let reads = 0;
    const api = {
      main: () => {
        reads++;
        if (reads === options.advanceAt && state.main === source)
          state.main = newer;
        if (options.churn && reads > options.advanceAt && state.main === newer)
          state.main = '9'.repeat(40);
        return state.main;
      },
      branch: () => state.branch,
      fetch: () => {},
      commit: (sha) => state.commits.get(sha),
      diff: (base, head) => state.commits.get(head)?.files || files,
      api: (endpoint) => {
        if (endpoint.includes('base='))
          throw new Error('Must discover PRs on any base');
        if (!endpoint.startsWith('pulls?'))
          throw new Error(`Unexpected API ${endpoint}`);
        return state.hasPr
          ? [{ ...copy(pr), head: { ...pr.head, sha: state.branch } }]
          : [];
      },
      read: (sha, file) =>
        state.equal.has(sha) || state.equalMains.has(sha)
          ? artifacts.find((output) => output.repositoryPath === file).content
          : null,
      run: (args) => {
        if (args[0] === 'rev-parse') return invocationSource;
        if (args[0] === 'status') return '';
        state.writes.push(args);
        if (args[0] === 'push') {
          if (options.leaseFailure) throw new Error('lease rejected');
          const head = args.at(-1).split(':')[0];
          const result = options.pushResult
            ? options.pushResult(args)
            : `To local-fixture\n*\t${args.at(-1)}\t[new branch]\nDone\n`;
          state.branch = head;
          state.equal.add(head);
          return result;
        }
        return '';
      },
      gh: (args) => {
        state.writes.push(args);
        if (options.responseLost && args[1] === 'create') state.hasPr = true;
        if (state.failures > 0) {
          state.failures--;
          throw new Error('Resource not accessible by integration');
        }
        state.hasPr = true;
        return 'https://github.com/0xIntuition/intuition-docs/pull/42';
      },
    };
    const stageFactory = (at, directory) => {
      state.staged.push(at);
      const root = path.join(directory, 'checkout');
      fs.mkdirSync(root);
      let head = at;
      return {
        root,
        generate: () => artifacts,
        working: () => revision(at),
        dispose: () => {},
        run: (args) => {
          if (args[0] === 'rev-parse') return head;
          if (args[0] === 'diff') return 'M\0static/llms-medium.txt\0';
          state.writes.push(args);
          if (args.includes('commit')) {
            head =
              options.candidateHead ||
              (++state.attempts).toString(16).padStart(40, '0');
            const metadata = copy(commit);
            metadata.sha = head;
            metadata.parents = [{ sha: at }];
            metadata.commit.message = `LLMS-Source: ${at}\nLLMS-Inputs: ${revision(at)}`;
            state.commits.set(head, metadata);
            if (!options.corruptCommit) state.equal.add(head);
          }
          return '';
        },
      };
    };
    return update({
      api,
      event: 'push',
      ref: 'refs/heads/main',
      stageFactory,
      revision,
      working: () => revision(invocationSource),
    });
  };
  return { state, run };
}

test('no-op, identical candidate and obsolete PR decisions do not write remotely', (t) => {
  for (const options of [
    { mainEqual: true },
    { existing: true, candidateEqual: true },
    { existing: true, mainEqual: true },
  ]) {
    const h = harness(t, options);
    assert.ok(['noop', 'unchanged', 'obsolete'].includes(h.run().action));
    assert.deepEqual(h.state.writes, []);
  }
});

test('bounded same-run delivery retries the owned head without another push and relists a lost-response PR', (t) => {
  for (const responseLost of [false, true]) {
    const h = harness(t, { failures: 1, responseLost });
    assert.equal(h.run().action, 'update');
    assert.equal(h.state.writes.filter((args) => args[0] === 'push').length, 1);
    assert.equal(h.state.writes.filter((args) => args[0] === 'pr').length, 2);
    if (responseLost)
      assert.equal(
        h.state.writes.filter((args) => args[0] === 'pr')[1][1],
        'edit',
      );
    assert.equal(h.run().action, 'unchanged');
  }
});

test('durable refusal and changed-input post-push failure preserve the same orphan with exact recovery evidence', (t) => {
  for (const options of [{ permissionFailure: true }, { advanceAt: 4 }]) {
    const h = harness(t, options);
    assert.throws(h.run, (error) => {
      assert.match(error.message, /successful-push-this-run=true/);
      assert.ok(error.message.includes(`candidate=${h.state.branch}`));
      assert.ok(error.message.includes(`source=${source}`));
      assert.match(error.message, /expected-SHA conditional cleanup/);
      assert.ok(error.message.includes(`inputs=${inputs}`));
      assert.ok(error.message.includes(`branch=${BRANCH}`));
      assert.match(error.message, /previous-branch=\(absent\)/);
      assert.match(error.message, /push-status=\{"flag":"\*","mapping":/);
      assert.doesNotMatch(error.message, /discard|run from current main|rerun/);
      if (options.advanceAt) {
        assert.match(error.message, /Main advanced after the proven push/);
        assert.ok(error.message.includes(`current-main=${newer}`));
        assert.equal(
          h.state.writes.filter((args) => args[0] === 'pr').length,
          0,
        );
      }
      return true;
    });
    const writes = h.state.writes.length;
    const orphan = h.state.branch;
    assert.throws(h.run, /ownership cannot be inferred/);
    assert.equal(h.state.branch, orphan);
    assert.equal(h.state.writes.length, writes);
    // Simulate authorized external cleanup after receipt/object/byte checks.
    // The worker does not perform cleanup; a lease conflict must leave it alone.
    const cleanup = (expected) => {
      if (h.state.hasPr || h.state.branch !== expected)
        throw new Error('cleanup lease/state conflict');
      h.state.branch = '';
    };
    assert.throws(() => cleanup(candidate), /conflict/);
    cleanup(orphan);
    h.state.failures = 0;
    assert.equal(h.run().action, 'update');
    assert.equal(h.state.hasPr, true);
    assert.throws(() => cleanup(h.state.branch), /conflict/);
  }
});

test('pre-push equivalent-input advancement restarts from exact new main; changed inputs and further churn fail', (t) => {
  for (const advanceAt of [1, 2, 3]) {
    const h = harness(t, { advanceAt, changedInputs: false });
    const result = h.run();
    assert.equal(result.source, newer);
    assert.equal(h.state.commits.get(result.head).parents[0].sha, newer);
    assert.equal(h.state.staged.at(-1), newer);
    assert.equal(h.state.writes.filter((args) => args[0] === 'push').length, 1);
    const changed = harness(t, { advanceAt });
    assert.throws(changed.run, /changed inputs/);
    assert.ok(!changed.state.writes.some((args) => args[0] === 'push'));
  }
  const churn = harness(t, { advanceAt: 1, changedInputs: false, churn: true });
  assert.throws(churn.run, /restart exhausted/);
  assert.ok(!churn.state.writes.some((args) => args[0] === 'push'));
});

test('equivalent inputs do not imply unchanged main mirror bytes: restart recomputes no-op and obsolete decisions', (t) => {
  for (const existing of [false, true]) {
    const h = harness(t, {
      existing,
      advanceAt: 2,
      changedInputs: false,
      newMainEqual: true,
    });
    const result = h.run();
    assert.equal(result.source, newer);
    assert.equal(result.action, existing ? 'obsolete' : 'noop');
    assert.deepEqual(h.state.staged, [source, newer]);
    assert.ok(
      !h.state.writes.some((args) => args[0] === 'push' || args[0] === 'pr'),
    );
  }
});

test('lease failures are surfaced and legacy candidates acquire current provenance without merge/approval', (t) => {
  assert.throws(harness(t, { leaseFailure: true }).run, /lease rejected/);
  const corrupt = harness(t, { corruptCommit: true });
  assert.throws(corrupt.run, /candidate bytes/);
  assert.ok(!corrupt.state.writes.some((args) => args[0] === 'push'));
  const h = harness(t, { existing: true, candidateEqual: true, legacy: true });
  assert.equal(h.run().action, 'update');
  assert.ok(h.state.writes.some((args) => args.includes('commit')));
  assert.ok(
    h.state.writes.some((args) => args[0] === 'pr' && args[1] === 'edit'),
  );
  assert.ok(
    !h.state.writes.some(
      (args) => args.includes('merge') || args.includes('approve'),
    ),
  );
});

test('PR checks pin event revisions and sole-parent delta, ignoring inconsistent live files API evidence', () => {
  const { checkPullRequest } = require('./llms-mirror');
  const artifacts = OUTPUTS.map((output) => ({
    ...output,
    content: output.relativePath,
  }));
  const make = () => ({
    eventHead: candidate,
    eventBase: source,
    api: {
      api: () => ({ ...pr, state: 'open', base: { ref: 'main', sha: source } }),
      files: () => {
        throw new Error('Live PR files endpoint must never be used');
      },
      diff: (base, head) => {
        assert.equal(base, source);
        assert.equal(head, candidate);
        return files;
      },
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
  ordinary.api.diff = () => [
    { filename: 'docs/_data/new.md', status: 'added' },
  ];
  assert.deepEqual(checkPullRequest(42, ordinary), { mirror: false });
  for (const mutate of [
    (o) => {
      o.api.diff = () => [
        ...files,
        { filename: 'static/unrelated.txt', status: 'added' },
      ];
    },
    (o) => {
      o.api.diff = (base, head, flags) =>
        flags?.mergeBase
          ? files
          : [...files, { filename: 'static/unrelated.txt', status: 'added' }];
    },
    (o) => {
      o.eventHead = newer;
      o.api.diff = () => files;
    },
    (o) => {
      o.revision = () => 'e'.repeat(64);
    },
    (o) => {
      o.working = () => 'e'.repeat(64);
    },
    (o) => {
      o.api.read = () => null;
    },
    (o) => {
      o.api.read = () => 'body drift';
    },
    (o) => {
      let calls = 0;
      o.api.api = () =>
        ++calls === 1 ? pr : { ...pr, head: { ...pr.head, sha: newer } };
    },
    (o) => {
      o.api.api = () => {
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
  const missingEvent = make();
  delete missingEvent.eventHead;
  assert.throws(() => checkPullRequest(42, missingEvent), /full commit SHA/);
});

test('pinned local Git evidence includes every path/status despite stale API file metadata and later live heads', (t) => {
  const { execFileSync } = require('node:child_process');
  const { client, checkPullRequest, parseDiff } = require('./llms-mirror');
  const { revisionFingerprint } = require('./lib/llms-inputs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-pinned-diff-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const run = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const write = (file, content) => {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  };
  const save = (message) => {
    run('add', '.');
    run(
      '-c',
      'user.name=GitHub Action',
      '-c',
      'user.email=action@github.com',
      'commit',
      '-qm',
      message,
    );
    return run('rev-parse', 'HEAD');
  };
  run('init', '-q');
  write('docs/input.md', 'source');
  for (const output of OUTPUTS) write(output.repositoryPath, 'old');
  const base = save('source');
  const fingerprint = revisionFingerprint(base, root);
  const artifacts = OUTPUTS.map((output) => ({
    ...output,
    content: output.relativePath,
  }));
  for (const output of artifacts) write(output.repositoryPath, output.content);
  const good = save(
    `mirror\n\nLLMS-Source: ${base}\nLLMS-Inputs: ${fingerprint}`,
  );
  const extra = 'static/extra\nwith\ttabs.txt';
  write(extra, 'inert');
  const bad = save(
    `mirror\n\nLLMS-Source: ${good}\nLLMS-Inputs: ${fingerprint}`,
  );
  const local = client({ root });
  assert.equal(revisionFingerprint(bad, root), fingerprint);
  assert.equal(local.diff(base, bad).length, 7);
  assert.ok(local.diff(base, bad).some((entry) => entry.filename === extra));
  assert.equal(local.commit(bad).parents[0].sha, good);
  let live = bad;
  const api = {
    ...local,
    main: () => base,
    fetch: () => {},
    files: () =>
      artifacts.map((output) => ({
        filename: output.repositoryPath,
        status: 'modified',
      })),
    api: () => ({
      ...copy(pr),
      head: { ...pr.head, sha: live },
      base: { ref: 'main', sha: base },
      state: 'open',
    }),
  };
  const options = {
    api,
    eventBase: base,
    eventHead: bad,
    generate: () => artifacts,
    revision: (sha) => revisionFingerprint(sha, root),
    working: () => fingerprint,
  };
  assert.throws(() => checkPullRequest(42, options), /only the six export/);
  assert.throws(
    () => checkPullRequest(42, { ...options, eventHead: good }),
    /Stale mirror event/,
  );
  live = good;
  assert.equal(
    checkPullRequest(42, { ...options, eventHead: good }).head,
    good,
  );
  assert.throws(() => parseDiff('M\0path'), /Malformed/);
  // --no-renames makes a rename's deletion visible even when both names are
  // allowlisted; mirrors may only add/modify, never remove an output.
  fs.renameSync(
    path.join(root, OUTPUTS[0].repositoryPath),
    path.join(root, OUTPUTS[1].repositoryPath),
  );
  const renamed = save('rename fixture');
  assert.ok(
    local.diff(bad, renamed).some((entry) => entry.status === 'removed'),
  );
  assert.throws(
    () => assertFiles(local.diff(bad, renamed)),
    /only the six export/,
  );
});

test('clean source staging loads the exact fetched tree and removes only its disposable worktree', (t) => {
  const { execFileSync } = require('node:child_process');
  const { createSourceStage } = require('./llms-mirror');
  const { revisionFingerprint } = require('./lib/llms-inputs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-stage-source-'));
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'llms-stage-output-'),
  );
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(directory, { recursive: true, force: true });
  });
  const run = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  fs.mkdirSync(path.join(root, 'scripts/lib'), { recursive: true });
  const program = `const fs=require('node:fs'),path=require('node:path');
    exports.renderArtifacts=()=>${JSON.stringify(OUTPUTS)}.map(o=>({...o,content:fs.readFileSync('source.txt','utf8')}));
    exports.writeArtifacts=(directory,outputs)=>{for(const o of outputs){const p=path.join(directory,o.relativePath);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,o.content)}};
    exports.validateArtifacts=(directory,outputs)=>{for(const o of outputs){if(fs.readFileSync(path.join(directory,o.relativePath),'utf8')!==o.content)throw Error('invalid staging')}};`;
  fs.writeFileSync(path.join(root, 'scripts/lib/llms-artifacts.js'), program);
  fs.writeFileSync(path.join(root, '.gitignore'), 'node_modules\n');
  fs.writeFileSync(path.join(root, 'source.txt'), 'first tree');
  run('init', '-q');
  run('add', '.');
  run(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.org',
    'commit',
    '-qm',
    'first',
  );
  const first = run('rev-parse', 'HEAD');
  fs.writeFileSync(path.join(root, 'source.txt'), 'second tree');
  run('add', '.');
  run(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.org',
    'commit',
    '-qm',
    'second',
  );
  const original = run('rev-parse', 'HEAD');
  const stage = createSourceStage(root, first, directory);
  try {
    assert.equal(stage.run(['rev-parse', 'HEAD']), first);
    assert.equal(stage.working(), revisionFingerprint(first, root));
    assert.deepEqual(
      stage.generate().map((output) => output.content),
      Array(6).fill('first tree'),
    );
    assert.equal(run('rev-parse', 'HEAD'), original);
    assert.equal(run('status', '--porcelain'), '');
  } finally {
    stage.dispose();
  }
  assert.equal(fs.existsSync(stage.root), false);
  assert.equal(
    run('worktree', 'list', '--porcelain').split('worktree ').length,
    2,
  );
});

// File-protocol Git proves status semantics independently of the remote model.
function localPushFixture(t) {
  const { execFileSync } = require('node:child_process');
  const { client } = require('./llms-mirror');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-push-receipt-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const sender = path.join(root, 'sender');
  const remote = path.join(root, 'receiver.git');
  fs.mkdirSync(sender);
  const run = (...args) =>
    execFileSync('git', args, {
      cwd: sender,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trimEnd();
  run('init', '-q');
  run('init', '--bare', '-q', remote);
  run('remote', 'add', 'origin', remote);
  const commit = (body) => {
    fs.writeFileSync(path.join(sender, 'file'), body);
    run('add', 'file');
    run(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.org',
      'commit',
      '-qm',
      body,
    );
    return run('rev-parse', 'HEAD');
  };
  const first = commit('first');
  const second = commit('second');
  const local = client({ root: sender });
  return {
    first,
    second,
    push: (args) => local.run(args),
    tip: () => run('--git-dir', remote, 'rev-parse', `refs/heads/${BRANCH}`),
  };
}

test('real bare Git receipts distinguish creation, fast-forward, force, up-to-date and lease refusal', (t) => {
  const f = localPushFixture(t);
  for (const [expected, head, flag] of [
    ['', f.first, '*'],
    [f.first, f.second, ' '],
    [f.second, f.first, '+'],
  ]) {
    const output = f.push(leaseArgs(expected, head));
    assert.equal(parsePushStatus(output, head).flag, flag);
    assert.equal(f.tip(), head);
  }
  for (const expected of ['', f.second]) {
    const output = f.push(leaseArgs(expected, f.first));
    assert.match(output, /\n=\t/);
    assert.throws(() => parsePushStatus(output, f.first), /did not prove/);
    assert.equal(f.tip(), f.first);
  }
  assert.throws(
    () => f.push(leaseArgs(f.second, f.second)),
    /stale info|failed to push/,
  );
  assert.equal(f.tip(), f.first);
});

test('already-present exact candidate with absent or stale expectation never grants delivery ownership', (t) => {
  const f = localPushFixture(t);
  f.push(leaseArgs('', f.first));
  for (const existing of [false, true]) {
    const h = harness(t, {
      existing,
      candidateHead: f.first,
      pushResult: f.push,
    });
    assert.throws(h.run, (error) => {
      assert.match(error.message, /Push ownership unproven/);
      assert.match(error.message, /successful-push-this-run=false/);
      assert.match(error.message, /push-status=\(unproven\)/);
      assert.ok(error.message.includes(`candidate=${f.first}`));
      return true;
    });
    assert.equal(f.tip(), f.first);
    assert.equal(h.state.writes.filter((args) => args[0] === 'pr').length, 0);
    if (!existing) {
      const writes = h.state.writes.length;
      assert.throws(h.run, /ownership cannot be inferred/);
      assert.equal(h.state.writes.length, writes);
    }
  }
});

test('unrelated, missing, ambiguous and malformed push statuses cannot produce a receipt or PR delivery', (t) => {
  const mapping = `${candidate}:refs/heads/${BRANCH}`;
  for (const output of [
    '',
    'Everything up-to-date',
    `To local\n*\t${mapping}\t[new branch]\nDone\nextra`,
    `To local\n*\t${mapping}\t[new branch]\n*\t${mapping}\t[new branch]\nDone`,
    `To local\n*\t${candidate}:refs/heads/other\t[new branch]\nDone`,
    `To local\n*\t${newer}:refs/heads/${BRANCH}\t[new branch]\nDone`,
    `To local\n* ${mapping} [new branch]\nDone`,
    `To local\n*\t${mapping}\t\nDone`,
    `To local\n!\t${mapping}\t[rejected]\nDone`,
    `To local\n-\t${mapping}\t[deleted]\nDone`,
  ]) {
    assert.throws(() => parsePushStatus(output, candidate), /did not prove/);
    const h = harness(t, {
      candidateHead: candidate,
      pushResult: () => output,
    });
    assert.throws(h.run, /successful-push-this-run=false/);
    assert.equal(h.state.branch, candidate);
    assert.ok(!h.state.writes.some((args) => args[0] === 'pr'));
  }
});

test('real proven local push supports bounded retry and observation-only post-push recovery', (t) => {
  for (const options of [{ failures: 1 }, { advanceAt: 4 }]) {
    const f = localPushFixture(t);
    const h = harness(t, {
      ...options,
      candidateHead: f.first,
      pushResult: f.push,
    });
    if (options.failures) {
      assert.equal(h.run().action, 'update');
      assert.equal(h.state.writes.filter((args) => args[0] === 'pr').length, 2);
      assert.equal(h.run().action, 'unchanged');
    } else {
      assert.throws(h.run, (error) => {
        assert.match(error.message, /Main advanced after the proven push/);
        assert.match(error.message, /successful-push-this-run=true/);
        assert.ok(error.message.includes(`candidate=${f.first}`));
        assert.doesNotMatch(
          error.message,
          /discard|run from current main|rerun/,
        );
        return true;
      });
      assert.equal(h.state.writes.filter((args) => args[0] === 'pr').length, 0);
      const writes = h.state.writes.length;
      assert.throws(h.run, /ownership cannot be inferred/);
      assert.equal(h.state.writes.length, writes);
    }
    assert.equal(h.state.writes.filter((args) => args[0] === 'push').length, 1);
    assert.equal(f.tip(), f.first);
  }
});

test('a transport error after a real write preserves the ambiguous ref without a receipt or delivery', (t) => {
  const f = localPushFixture(t);
  const messages = [];
  t.mock.method(console, 'log', (message) => messages.push(message));
  const h = harness(t, {
    candidateHead: f.first,
    pushResult: (args) => {
      f.push(args);
      throw new Error('transport failed; remote outcome unknown');
    },
  });
  assert.throws(h.run, (error) => {
    assert.match(error.message, /transport failed; remote outcome unknown/);
    assert.match(error.message, /successful-push-this-run=false/);
    assert.ok(error.message.includes(`candidate=${f.first}`));
    return true;
  });
  assert.equal(f.tip(), f.first);
  assert.ok(!h.state.writes.some((args) => args[0] === 'pr'));
  assert.ok(
    !messages.some((message) => message.startsWith('LLMS successful push:')),
  );
});
