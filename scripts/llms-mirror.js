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
  validateArtifacts,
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
    `--force-with-lease=refs/heads/${BRANCH}:${expected || ''}`,
    'origin',
    `${destination}:refs/heads/${BRANCH}`,
  ];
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
  const files = (number) => api(`pulls/${number}/files?per_page=100`);
  const commit = (sha) => api(`commits/${assertSha(sha)}`);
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
  return { run, gh, api, main, fetch, branch, files, commit, read };
}

function update({
  root = ROOT,
  api = client({ root }),
  event = process.env.GITHUB_EVENT_NAME,
  ref = process.env.GITHUB_REF,
  generate = renderArtifacts,
  validate = validateArtifacts,
  revision = (sha) => revisionFingerprint(sha, root),
  working = () => workingFingerprint(root),
} = {}) {
  assertTrigger(event, ref);
  const source = assertSha(api.run(['rev-parse', 'HEAD']));
  assertFresh(source, api.main());
  if (api.run(['status', '--porcelain']))
    throw new Error('Mirror generation requires a clean committed checkout');
  const inputs = revision(source);
  if (inputs !== working())
    throw new Error('Working inputs differ from the source commit');
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-mirror-'));
  try {
    const artifacts = generate();
    writeArtifacts(stage, artifacts);
    validate(stage, artifacts);
    const expected = api.branch();
    let candidateInputs;
    const prs = api.api(
      `pulls?state=open&base=main&head=0xIntuition:${BRANCH}&per_page=100`,
    );
    if (prs.length > 1)
      throw new Error('Multiple mirror PRs require maintainer reconciliation');
    const pr = prs[0];
    if (pr) {
      if (pr.head.sha !== expected)
        throw new Error('Mirror branch changed during discovery');
      assertProvenance(pr, api.files(pr.number), api.commit(expected), {
        legacy: true,
      });
    }
    if (expected) {
      api.fetch(expected);
      // Even an orphaned branch must have only generated changes and the
      // expected bot commit shape before we overwrite it.
      const existing = api.commit(expected);
      const owner =
        pr ||
        api
          .api(
            `pulls?state=all&base=main&head=0xIntuition:${BRANCH}&per_page=100`,
          )
          .find((candidate) => candidate.head.sha === expected);
      if (!owner)
        throw new Error(
          'Existing branch has no verified bot PR; preserve it for a maintainer',
        );
      candidateInputs = assertProvenance(owner, existing.files, existing, {
        legacy: true,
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
    assertFresh(source, api.main());
    if (api.branch() !== expected)
      throw new Error('Mirror branch changed; retry without overwriting it');
    if (action === 'obsolete') {
      // Closing a PR has no compare-and-swap API. Preserve the branch and emit
      // an exact-head close instruction instead of racing a newer writer.
      console.log(
        `Obsolete bot-only PR #${pr.number} at ${expected}: main already has these artifacts. Maintainer: recheck both SHAs, then close this PR; do not merge it.`,
      );
      return { action, source, head: expected, pr: pr.number };
    }
    if (action === 'noop' || action === 'unchanged') {
      console.log(`Mirror ${action}; no commit, push or PR mutation.`);
      return { action, source, head: expected };
    }
    if (action === 'update') {
      writeArtifacts(path.join(root, 'static'), artifacts);
      api.run(['add', '--', ...ALLOWED]);
      const changed = api
        .run(['diff', '--cached', '--name-only'])
        .split('\n')
        .filter(Boolean);
      if (!changed.length || changed.some((file) => !ALLOWED.has(file)))
        throw new Error('Unexpected mirror changeset');
      api.run([
        '-c',
        'user.name=GitHub Action',
        '-c',
        'user.email=action@github.com',
        'commit',
        '-m',
        `${TITLE}\n\nLLMS-Source: ${source}\nLLMS-Inputs: ${inputs}`,
      ]);
      assertFresh(source, api.main());
      api.run(leaseArgs(expected, 'HEAD'));
    }
    const head = assertSha(
      api.run(['rev-parse', action === 'update' ? 'HEAD' : expected]),
    );
    assertFresh(source, api.main());
    if (api.branch() !== head)
      throw new Error(
        'Mirror head changed before PR delivery; retry from current main',
      );
    const body = `Checked-in export mirror; site builds generate their own complete artifacts.\n\nSource: ${source}\nInput fingerprint: ${inputs}\n\nOutput SHA-256:\n\n\`\`\`json\n${JSON.stringify(artifactHashes(artifacts), null, 2)}\n\`\`\`\n\nApprove the GITHUB_TOKEN-created workflows, wait for all required checks, then run the documented current-base verification immediately before a checked manual merge. No auto-merge is requested. Raw GitHub files may lag published exports.\n`;
    const bodyFile = path.join(stage, 'pr-body.md');
    fs.writeFileSync(bodyFile, body);
    // Re-list after the push. A concurrent external creator must be verified,
    // never silently reused based only on the fixed branch name.
    const open = api.api(
      `pulls?state=open&base=main&head=0xIntuition:${BRANCH}&per_page=100`,
    );
    if (open.length > 1)
      throw new Error('Multiple mirror PRs require maintainer reconciliation');
    if (open[0]) {
      assertProvenance(open[0], api.files(open[0].number), api.commit(head));
      api.gh([
        'pr',
        'edit',
        String(open[0].number),
        '--repo',
        REPOSITORY,
        '--body-file',
        bodyFile,
      ]);
    } else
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
    console.log(
      `Mirror candidate ${head} delivered. Maintainer workflow approval and checked manual merge are required.`,
    );
    return { action, source, head };
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

function checkPullRequest(
  number,
  {
    api = client(),
    requireMirror = false,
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
  const files = api.files(number);
  const onlyOutputs =
    files.length > 0 && files.every((file) => ALLOWED.has(file.filename));
  const claimsMirror = pr.head?.ref === BRANCH;
  if (!onlyOutputs && !claimsMirror && !requireMirror) {
    console.log(
      'Source PR: generated staging validation applies; no committed mirror freshness requirement.',
    );
    return { mirror: false };
  }
  const head = assertSha(pr.head.sha);
  const provenance = assertProvenance(pr, files, api.commit(head));
  const base = api.main();
  api.fetch(head);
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
  // CI checks out the PR merge revision. Its inputs must equal current main;
  // a local maintainer can use the same command from matching main inputs.
  if (working() !== inputs)
    throw new Error(
      'Run verification from a checkout with the current main inputs',
    );
  const artifacts = generate();
  if (!sameOutputs((file) => api.read(head, file), artifacts))
    throw new Error('Committed mirror is missing or stale');
  assertFresh(base, api.main());
  if (api.api(`pulls/${number}`).head.sha !== head)
    throw new Error('PR head changed during verification');
  console.log(
    `Mirror freshness verified: PR #${number}, head ${head}, main ${base}, inputs ${inputs}. This is not a merge authorization or an atomic merge guard.`,
  );
  return { mirror: true, head, base, inputs };
}
if (require.main === module) {
  try {
    const [mode, number] = process.argv.slice(2);
    if (mode === 'update') update();
    else if (mode === 'check-pr' || mode === 'verify-merge')
      checkPullRequest(number, { requireMirror: mode === 'verify-merge' });
    else
      throw new Error(
        'Usage: llms-mirror.js update | check-pr <number> | verify-merge <number>',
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
  sameOutputs,
  decision,
  update,
  checkPullRequest,
};
