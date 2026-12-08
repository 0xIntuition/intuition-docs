#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const {
  ROOT,
  OUTPUTS,
  renderArtifacts,
  writeArtifacts,
  artifactHashes,
} = require('./lib/llms-artifacts');
const {
  git,
  revisionFingerprint,
  workingFingerprint,
} = require('./lib/llms-inputs');
const BRANCH = 'auto/llms-regeneration';
const REPOSITORY = '0xIntuition/intuition-docs';
const TITLE = '🤖 Auto-update llms.txt files';
const ALLOWED = new Set(OUTPUTS.map((output) => output.repositoryPath));
const SHA = /^[a-f0-9]{40}$/;

function assertSha(value) {
  if (!SHA.test(value || '')) throw new Error('Expected a full commit SHA');
  return value;
}
function assertTrigger(event, ref) {
  if (
    !['push', 'workflow_dispatch'].includes(event) ||
    ref !== 'refs/heads/main'
  )
    throw new Error('Mirror updates require a push or manual dispatch on main');
}
function assertFiles(files) {
  if (
    !files.length ||
    files.length > OUTPUTS.length ||
    files.some(
      (file) =>
        !ALLOWED.has(file.filename) ||
        !['modified', 'added'].includes(file.status),
    )
  )
    throw new Error('Mirror PR must add or modify only the six export files');
}
function assertProvenance(pr, files, commit, { legacy = false } = {}) {
  if (
    pr.user?.login !== 'github-actions[bot]' ||
    pr.head?.ref !== BRANCH ||
    pr.head?.repo?.full_name !== REPOSITORY ||
    pr.base?.ref !== 'main'
  )
    throw new Error(
      'Unverified mirror PR identity; preserve it for a maintainer',
    );
  assertFiles(files);
  if (
    commit.sha !== pr.head.sha ||
    commit.parents?.length !== 1 ||
    commit.commit?.author?.name !== 'GitHub Action' ||
    commit.commit?.author?.email !== 'action@github.com' ||
    commit.commit?.committer?.name !== 'GitHub Action' ||
    commit.commit?.committer?.email !== 'action@github.com'
  )
    throw new Error('Unverified mirror commit identity or ancestry');
  const message = commit.commit.message;
  const source =
    message.match(/^LLMS-Source: ([a-f0-9]{40})$/m)?.[1] ||
    (legacy &&
      message.match(
        /^Generated from documentation changes in commit ([a-f0-9]{40})$/m,
      )?.[1]);
  if (!source || source !== commit.parents[0].sha)
    throw new Error('Mirror provenance must identify its sole source parent');
  const inputs = message.match(/^LLMS-Inputs: ([a-f0-9]{64})$/m)?.[1];
  if (!inputs && !legacy)
    throw new Error(
      'Missing mirror input fingerprint; regenerate with the current workflow',
    );
  return { source, inputs };
}
function assertFresh(expected, actual) {
  if (expected !== actual)
    throw new Error(
      'Main advanced during regeneration; discard this candidate and run from current main',
    );
}
function leaseArgs(expected, destination) {
  if (expected) assertSha(expected);
  return [
    'push',
    '--porcelain',
    `--force-with-lease=refs/heads/${BRANCH}:${expected || ''}`,
    'origin',
    `${destination}:refs/heads/${BRANCH}`,
  ];
}
// Exit zero can mean an already-present candidate despite a stale lease.
// Only this invocation's exact porcelain creation/update proves a write. Do
// not trim status lines: a leading space is Git's fast-forward status flag.
function parsePushStatus(output, head) {
  const mapping = `${assertSha(head)}:refs/heads/${BRANCH}`;
  const lines = String(output).split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  const status = lines[1]?.match(/^([ *+])\t([^\t]+)\t([^\t\r\n]+)$/);
  if (
    lines.length !== 3 ||
    !/^To \S.*$/.test(lines[0]) ||
    lines[2] !== 'Done' ||
    !status ||
    status[2] !== mapping
  )
    throw new Error(
      'Git porcelain did not prove an exact candidate-to-fixed-ref write',
    );
  return { flag: status[1], mapping: status[2] };
}
function sameOutputs(read, artifacts) {
  return artifacts.every((output) => {
    const content = read(output.repositoryPath);
    return (
      content !== null &&
      Buffer.from(content).equals(Buffer.from(output.content))
    );
  });
}
function decision({ mainEqual, candidateEqual, candidateCurrent, hasPr }) {
  if (mainEqual) return hasPr ? 'obsolete' : 'noop';
  if (candidateEqual && candidateCurrent)
    return hasPr ? 'unchanged' : 'create-pr';
  return 'update';
}

// Parse Git's complete no-renames name/status stream, never a live PR files
// response. NUL boundaries preserve filenames containing tabs/newlines.
function parseDiff(output) {
  if (!output) return [];
  const parts = output.split('\0');
  if (parts.pop() !== '' || parts.length % 2)
    throw new Error('Malformed pinned Git diff');
  const statuses = {
    A: 'added',
    M: 'modified',
    D: 'removed',
    T: 'typechanged',
  };
  const files = [];
  for (let i = 0; i < parts.length; i += 2) {
    if (!statuses[parts[i]] || !parts[i + 1])
      throw new Error('Unsupported pinned Git diff status');
    files.push({ filename: parts[i + 1], status: statuses[parts[i]] });
  }
  return files;
}

function client({ root = ROOT } = {}) {
  const run = (args) => git(args, { root });
  const gh = (args) =>
    execFileSync('gh', args, {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }).trim();
  const api = (endpoint) =>
    JSON.parse(gh(['api', `repos/${REPOSITORY}/${endpoint}`]));
  const main = () => assertSha(api('git/ref/heads/main').object.sha);
  const fetch = (sha) => {
    assertSha(sha);
    run(['fetch', '--no-tags', 'origin', sha]);
  };
  const branch = () =>
    run(['ls-remote', '--heads', 'origin', `refs/heads/${BRANCH}`]).split(
      /\s/,
    )[0] || '';
  const diff = (base, head, { mergeBase = false } = {}) => {
    assertSha(base);
    assertSha(head);
    const from = mergeBase ? assertSha(run(['merge-base', base, head])) : base;
    return parseDiff(
      run(['diff', '--name-status', '-z', '--no-renames', from, head, '--']),
    );
  };
  const commit = (sha) => {
    const [
      oid,
      parents,
      authorName,
      authorEmail,
      committerName,
      committerEmail,
      message,
    ] = run([
      'show',
      '--no-patch',
      '--format=%H%x00%P%x00%an%x00%ae%x00%cn%x00%ce%x00%B',
      assertSha(sha),
    ]).split('\0');
    return {
      sha: oid,
      parents: parents
        ? parents.split(' ').map((parent) => ({ sha: assertSha(parent) }))
        : [],
      commit: {
        author: { name: authorName, email: authorEmail },
        committer: { name: committerName, email: committerEmail },
        message,
      },
    };
  };
  const read = (sha, file) => {
    try {
      return execFileSync('git', ['show', `${assertSha(sha)}:${file}`], {
        cwd: root,
        maxBuffer: 16 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      return null;
    }
  };
  return { run, gh, api, main, fetch, branch, diff, commit, read };
}

function verifyCandidate(api, pr, head, { legacy = false, base } = {}) {
  api.fetch(head);
  const commit = api.commit(head);
  if (commit.parents?.length !== 1)
    throw new Error('Mirror must have one source parent');
  const parent = assertSha(commit.parents[0].sha);
  api.fetch(parent);
  const provenance = assertProvenance(pr, api.diff(parent, head), commit, {
    legacy,
  });
  if (base) assertFiles(api.diff(base, head, { mergeBase: true }));
  return provenance;
}

// Each attempt gets a detached, disposable source tree. A bounded restart never
// rebases a candidate or changes the original checkout's branch/working files.
function createSourceStage(root, source, directory) {
  const checkout = path.join(directory, 'source');
  const output = path.join(directory, 'outputs');
  git(['worktree', 'add', '--detach', checkout, assertSha(source)], { root });
  const dispose = () =>
    git(['worktree', 'remove', '--force', checkout], { root });
  try {
    fs.symlinkSync(
      path.join(root, 'node_modules'),
      path.join(checkout, 'node_modules'),
      'dir',
    );
    return {
      root: checkout,
      run: (args) => git(args, { root: checkout }),
      working: () => workingFingerprint(checkout),
      generate: () => {
        execFileSync(
          process.execPath,
          [
            '-e',
            "const a=require('./scripts/lib/llms-artifacts'); const out=a.renderArtifacts(); a.writeArtifacts(process.argv[1],out); a.validateArtifacts(process.argv[1],out);",
            output,
          ],
          { cwd: checkout, stdio: 'inherit' },
        );
        return OUTPUTS.map((entry) => ({
          ...entry,
          content: fs.readFileSync(
            path.join(output, entry.relativePath),
            'utf8',
          ),
        }));
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

function recoveryMessage(
  { head, source, inputs, expected, receipt = false, pushStatus },
  reason,
) {
  return `${reason}\nMirror recovery required: repository=${REPOSITORY}; branch=${BRANCH}; candidate=${head}; source=${source}; inputs=${inputs}; previous-branch=${expected || '(absent)'}; successful-push-this-run=${receipt}; push-status=${pushStatus ? JSON.stringify(pushStatus) : '(unproven)'}. Preserve the branch. Follow LLM_EXPORTS.md “Stranded candidate recovery”: authenticate the authorized successful-push run, verify the sole-parent/allowlisted Git delta and reproduced bytes, recheck main/branch/no-PR state, then use expected-SHA conditional cleanup only if authorized. Stop on uncertain ownership, any PR or a lease conflict; never create a human-owned mirror PR.`;
}

class RestartFromMain extends Error {
  constructor(sha) {
    super(`Restart once from equivalent-input main ${sha}`);
    this.sha = sha;
  }
}

function update({
  root = ROOT,
  api = client({ root }),
  event = process.env.GITHUB_EVENT_NAME,
  ref = process.env.GITHUB_REF,
  stageFactory = (source, directory) =>
    createSourceStage(root, source, directory),
  revision = (sha) => revisionFingerprint(sha, root),
  working = () => workingFingerprint(root),
} = {}) {
  assertTrigger(event, ref);
  let source = assertSha(api.run(['rev-parse', 'HEAD']));
  if (api.run(['status', '--porcelain']))
    throw new Error('Mirror generation requires a clean committed checkout');
  const inputs = revision(source);
  if (inputs !== working())
    throw new Error('Working inputs differ from the source commit');
  for (let attempt = 0; attempt < 2; attempt++) {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-mirror-'));
    let stage;
    let pushed;
    const beforePush = () => {
      const latest = api.main();
      if (latest === source) return;
      api.fetch(latest);
      if (revision(latest) !== inputs)
        throw new Error(
          'Main advanced with changed inputs; run from current main',
        );
      if (attempt)
        throw new Error(
          'Main kept advancing; bounded restart exhausted; run from current main',
        );
      throw new RestartFromMain(latest);
    };
    try {
      beforePush();
      api.fetch(source);
      stage = stageFactory(source, directory);
      if (
        stage.run(['rev-parse', 'HEAD']) !== source ||
        stage.working() !== inputs
      )
        throw new Error('Staging does not match the exact source commit');
      const artifacts = stage.generate();
      if (stage.working() !== inputs)
        throw new Error('Inputs changed during staging');
      const expected = api.branch();
      const list = (state = 'open') =>
        api.api(`pulls?state=${state}&head=0xIntuition:${BRANCH}&per_page=100`);
      const prs = list();
      if (prs.length > 1)
        throw new Error(
          'Multiple mirror PRs require maintainer reconciliation',
        );
      const pr = prs[0];
      if (pr && pr.head.sha !== expected)
        throw new Error('Mirror branch changed during discovery');
      let candidateInputs;
      if (expected) {
        const owner =
          pr ||
          list('all').find((candidate) => candidate.head.sha === expected);
        if (!owner) {
          api.fetch(expected);
          const parent =
            api.commit(expected).parents?.[0]?.sha || '(unverified)';
          throw new Error(
            recoveryMessage(
              {
                head: expected,
                source: parent,
                inputs: '(unverified)',
                expected,
              },
              'Existing branch has no verified bot PR; ownership cannot be inferred from commit text or bytes.',
            ),
          );
        }
        candidateInputs = verifyCandidate(api, owner, expected, {
          legacy: true,
          base: source,
        }).inputs;
      }
      const action = decision({
        mainEqual: sameOutputs((file) => api.read(source, file), artifacts),
        candidateEqual:
          Boolean(expected) &&
          sameOutputs((file) => api.read(expected, file), artifacts),
        candidateCurrent:
          Boolean(expected) &&
          candidateInputs === inputs &&
          revision(expected) === inputs,
        hasPr: Boolean(pr),
      });
      beforePush();
      if (api.branch() !== expected)
        throw new Error('Mirror branch changed; retry without overwriting it');
      if (action === 'obsolete') {
        console.log(
          `Obsolete bot-only PR #${pr.number} at ${expected}: main ${source} already has these artifacts. Maintainer: recheck both SHAs, then close this PR; do not merge it.`,
        );
        return { action, source, head: expected, pr: pr.number };
      }
      if (action === 'noop' || action === 'unchanged') {
        console.log(`Mirror ${action}; no commit, push or PR mutation.`);
        return { action, source, head: expected };
      }
      let head = expected;
      if (action === 'update') {
        writeArtifacts(path.join(stage.root, 'static'), artifacts);
        stage.run(['add', '--', ...ALLOWED]);
        assertFiles(
          parseDiff(
            stage.run([
              'diff',
              '--cached',
              '--name-status',
              '-z',
              '--no-renames',
            ]),
          ),
        );
        stage.run([
          '-c',
          'user.name=GitHub Action',
          '-c',
          'user.email=action@github.com',
          'commit',
          '-m',
          `${TITLE}\n\nLLMS-Source: ${source}\nLLMS-Inputs: ${inputs}`,
        ]);
        head = assertSha(stage.run(['rev-parse', 'HEAD']));
        assertFiles(api.diff(source, head));
        if (!sameOutputs((file) => api.read(head, file), artifacts))
          throw new Error(
            'Committed candidate bytes differ from validated staging',
          );
        beforePush();
        let pushStatus;
        try {
          pushStatus = parsePushStatus(
            api.run(leaseArgs(expected, head)),
            head,
          );
        } catch (error) {
          throw new Error(
            recoveryMessage(
              { head, source, inputs, expected },
              `Push ownership unproven: ${error.message}`,
            ),
          );
        }
        pushed = { head, source, inputs, expected, receipt: true, pushStatus };
        console.log(
          `LLMS successful push: ${JSON.stringify({ ...pushed, branch: BRANCH, run: process.env.GITHUB_RUN_ID || null })}`,
        );
      }
      const bodyFile = path.join(directory, 'pr-body.md');
      fs.writeFileSync(
        bodyFile,
        `Checked-in export mirror; site builds generate their own complete artifacts.\n\nSource: ${source}\nInput fingerprint: ${inputs}\n\nOutput SHA-256:\n\n\`\`\`json\n${JSON.stringify(artifactHashes(artifacts), null, 2)}\n\`\`\`\n\nApprove the GITHUB_TOKEN-created workflows, wait for head-specific PR checks, then run the documented current-base verification before checked manual merge. No auto-merge is requested. Raw GitHub files may lag published exports.\n`,
      );
      // Retry delivery at most once, only while this invocation holds evidence
      // of its own successful push. Every retry re-lists and verifies the PR.
      for (let delivery = 0; ; delivery++) {
        const deliveryMain = api.main();
        if (pushed && source !== deliveryMain)
          throw new Error(
            `Main advanced after the proven push: source=${source}; current-main=${deliveryMain}`,
          );
        assertFresh(source, deliveryMain);
        if (api.branch() !== head)
          throw new Error('Mirror head changed before PR delivery');
        const open = list();
        if (open.length > 1)
          throw new Error(
            'Multiple mirror PRs require maintainer reconciliation',
          );
        if (open[0]) verifyCandidate(api, open[0], head, { base: source });
        try {
          if (open[0])
            api.gh([
              'pr',
              'edit',
              String(open[0].number),
              '--repo',
              REPOSITORY,
              '--body-file',
              bodyFile,
            ]);
          else
            api.gh([
              'pr',
              'create',
              '--repo',
              REPOSITORY,
              '--base',
              'main',
              '--head',
              BRANCH,
              '--title',
              TITLE,
              '--body-file',
              bodyFile,
            ]);
          break;
        } catch (error) {
          if (!pushed || delivery) throw error;
          console.log(
            `PR delivery failed; rechecking the same successfully pushed candidate before one retry: ${error.message}`,
          );
        }
      }
      console.log(
        `Mirror candidate ${head} delivered. Maintainer workflow approval and checked manual merge are required.`,
      );
      return { action, source, head };
    } catch (error) {
      if (pushed) throw new Error(recoveryMessage(pushed, error.message));
      if (!(error instanceof RestartFromMain)) throw error;
      source = error.sha;
      console.log(error.message);
    } finally {
      try {
        stage?.dispose();
      } finally {
        fs.rmSync(directory, { recursive: true, force: true });
      }
    }
  }
  throw new Error('Bounded main restart exhausted');
}

function checkPullRequest(
  number,
  {
    api = client(),
    requireMirror = false,
    eventHead,
    eventBase,
    generate = renderArtifacts,
    revision = revisionFingerprint,
    working = workingFingerprint,
  } = {},
) {
  if (!/^\d+$/.test(String(number)))
    throw new Error('Expected a pull request number');
  const pr = api.api(`pulls/${number}`);
  if (requireMirror && pr.state !== 'open')
    throw new Error('Merge verification requires an open PR');
  const head = assertSha(
    eventHead ?? (requireMirror ? pr.head.sha : undefined),
  );
  const eventBaseSha = assertSha(
    eventBase ?? (requireMirror ? pr.base.sha : undefined),
  );
  api.fetch(head);
  api.fetch(eventBaseSha);
  const files = api.diff(eventBaseSha, head, { mergeBase: true });
  const onlyOutputs =
    files.length > 0 && files.every((file) => ALLOWED.has(file.filename));
  const claimsMirror = pr.head?.ref === BRANCH;
  if (!onlyOutputs && !claimsMirror && !requireMirror) {
    console.log(
      'Source PR event: generated staging validation applies; no committed mirror freshness requirement.',
    );
    return { mirror: false };
  }
  if (pr.head.sha !== head)
    throw new Error(
      'Stale mirror event: live PR head differs from the checked event',
    );
  assertFiles(files);
  const provenance = verifyCandidate(api, pr, head);
  const base = api.main();
  api.fetch(base);
  const inputs = revision(base);
  if (
    provenance.inputs !== inputs ||
    revision(head) !== inputs ||
    revision(provenance.source) !== inputs
  )
    throw new Error(
      'Mirror inputs are stale against current main; regenerate before merge',
    );
  if (working() !== inputs)
    throw new Error(
      'Run verification from a checkout with the current main inputs',
    );
  if (!sameOutputs((file) => api.read(head, file), generate()))
    throw new Error('Committed mirror is missing or stale');
  assertFresh(base, api.main());
  if (api.api(`pulls/${number}`).head.sha !== head)
    throw new Error('PR head changed during verification');
  console.log(
    `Mirror freshness verified: PR #${number}, event head ${head}, event base ${eventBaseSha}, current main ${base}, inputs ${inputs}. This is not a merge authorization or an atomic merge guard.`,
  );
  return { mirror: true, head, base, inputs };
}
if (require.main === module) {
  try {
    const [mode, number, eventHead, eventBase] = process.argv.slice(2);
    if (mode === 'update') update();
    else if (mode === 'check-pr' || mode === 'verify-merge')
      checkPullRequest(number, {
        requireMirror: mode === 'verify-merge',
        eventHead,
        eventBase,
      });
    else
      throw new Error(
        'Usage: llms-mirror.js update | check-pr <number> <event-head> <event-base> | verify-merge <number>',
      );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = {
  BRANCH,
  REPOSITORY,
  assertTrigger,
  assertFiles,
  assertProvenance,
  assertFresh,
  leaseArgs,
  parsePushStatus,
  sameOutputs,
  decision,
  parseDiff,
  client,
  createSourceStage,
  update,
  checkPullRequest,
};
