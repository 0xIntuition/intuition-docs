# Documentation export lifecycle

Source pages, curated indexes and repository configuration are authoritative. `npm run build` generates and validates exports from those exact checkout inputs, builds native HTML and page Markdown, then installs and verifies all six bundles in the publish directory. The checked-in `static/` bundles are a convenience mirror; an ordinary source PR does not need to refresh them. Published exports do not wait for the mirror PR.

This implements [Documentation Agent Setup](https://linear.app/0xintuition/project/documentation-agent-setup-86fd08df9ac2). The existing curated-index versus comprehensive full/medium contract and fixed regeneration PR are retained. Semantic improvements to medium condensation, broader context-pack qualification and rollout discovery remain separate work.

## Version, URL and date contract

The configured canonical origin is `docusaurus.config.js` → `url`, currently `https://www.docs.intuition.systems`. `docs-versions.config.js` defines version identity independently of the default navigation selection. The V1 navigation default introduced in PR 126 does not change the root bundles to V1.

| Version | Index | Medium | Full |
| --- | --- | --- | --- |
| V2 (`current`) | `/llms.txt` | `/llms-medium.txt` | `/llms-full.txt` |
| V1 | `/docs/v1/llms.txt` | `/docs/v1/llms-medium.txt` | `/docs/v1/llms-full.txt` |

There are no additional V2 aliases. Native page Markdown remains at the canonical HTML route plus `.md`, including `/docs.md` and `/docs/v1.md`. Generated category shells are excluded from authored-page bundles. Each index retains its curated head and complete optional directory; full and medium cover every eligible page in their own version. Medium retains the existing condensation behavior.

The serializer resolves source-relative page links through document metadata (including slugs, IDs and nested paths), preserves query/fragment suffixes, and keeps explicit cross-version links. Legacy unqualified V1 bundle links select the V1 siblings; explicit absolute URLs and links labelled V2 keep their meaning. Shared V2 home navigation is labelled. Examples/code and assets are not interpreted as documentation prose links. Frozen V1 sources are not edited to achieve these corrections.

V1 `last_updated` comes only from the frozen `scripts/llms-v1-last-updated.json` map. V2 includes `last_updated` only when explicitly authored in front matter; Git history, checkout depth and build time do not invent dates. Page ordering is deterministic. Source revision and input hashes belong in build evidence and mirror commit provenance, never in self-changing export metadata.

## Commands and build ownership

Use a Node version satisfying `package.json` engines and the committed lockfile. Install the isolated examples with `npm ci --ignore-scripts --prefix examples/v2` when running the repository's example checks.

```sh
npm ci
npm run validate-generated-llms
npm test
npm run build
# Verify final bytes without writing:
npm run check-llms -- --output-dir build
```

`validate-generated-llms` renders all six into a new temporary directory, checks exact bytes, version coverage, curated links and source links, then removes staging. The build uses the same inventory (`scripts/lib/llms-artifacts.js`) and validation. Docusaurus sees the staged exports even if committed mirrors are stale or missing. The build removes its prior output, builds HTML and native Markdown at the same checkout, rejects input changes during the build, copies the validated bundles into their exact final paths, validates native outputs, and writes `build/llms-build.json` with the source revision, input fingerprint and six SHA-256 hashes. Any failure removes the partial `build/` directory and returns a nonzero exit status. It never fetches newer source or uses a previously generated bundle as truth.

The input fingerprint covers the declared source/configuration/serializer/validation inputs; a local development build may include uncommitted input changes, which its fingerprint records. Release builders must use a clean checkout at the intended revision and retain the evidence with the artifact. The build does not edit sources or committed bundles. Native build caches cannot substitute for staging or pass the final byte comparison.

`render.yaml` uses `npm ci && npm run build` and publishes `build/`; `npm run deploy` also runs this validated build before Docusaurus deploys with `--skip-build`. Running Docusaurus build/deploy directly bypasses this contract and is not a supported publisher entry point. These commands do not prove that a provider is configured to use the repository settings.

To deliberately refresh the repository mirror locally (for example with a generator implementation change; standalone output-only PRs are reserved for the verified bot lifecycle):

```sh
npm run generate-llms
npm run check-llms
# Optional isolated version/format and directory:
node scripts/generate-llms-full.js --version v1 --medium-only --output-dir /tmp/llms-preview
node scripts/generate-llms-full.js --version v1 --medium-only --output-dir /tmp/llms-preview --check
```

Selectors are `current`, `v1` and `all` (default). Omitting `--version` generates all six. `--check` renders in memory and fails on missing files or any body drift without creating or rewriting files. Symlinked output paths are rejected. Directory-aware coverage/link checks are also available via `--output-dir`. Source CI uses fresh staging instead of requiring the mirror to match the source PR. Freeze, synchronized snippet, release-pin and source validations remain required.

## Post-main mirror and maintainer merge contract

The `Generate LLMs.txt Files` workflow runs after main pushes matching the authoritative input list and on manual dispatch **on main only**. It has no schedule. The list includes entire serializer/helper, plugin, source, docs and workflow directories, root configuration/dependency files, frozen metadata and the release manifest; a regression test keeps it aligned with `scripts/lib/llms-inputs.js`. All six mirror files are excluded from inputs, so a mirror-only merge cannot trigger a regeneration loop.

One concurrency group serializes queued runs, but correctness also requires the script's guards: exact main SHA before/after generation and before push/PR delivery, a clean source checkout, a content fingerprint, and an explicit expected-head lease when replacing `auto/llms-regeneration`. The candidate commit has only additions/modifications within the six-file allowlist, one source parent, bot author/committer, and `LLMS-Source`/`LLMS-Inputs` trailers. The PR must be created by `github-actions[bot]`, target main, and come from the same repository/fixed branch. Branch names and labels alone confer no trust. Checks independently reproduce the bytes and compare input fingerprints against current main.

- **Main already matches:** no commit, push or PR creation. If a verified obsolete bot-only PR remains open, the run reports its exact head for a maintainer to recheck and close. It does not close or delete automatically: GitHub's PR-close API has no expected-head condition, so an automatic close could race a newer writer.
- **Existing candidate matches current inputs and bytes:** no duplicate commit or branch push; an existing open PR is left alone. A verified candidate without an open PR can be delivered as a PR.
- **Main advanced / branch lease rejected:** fail visibly. Run the workflow from current main; never force-push manually to override a rejected lease. If main moves just after the push, the stale candidate can remain on the branch but cannot pass current-base verification. A current-main run replaces it safely.
- **Unverified branch/PR, extra changed files or unexpected ancestry:** preserve it and stop for a maintainer. Only the known prior bot commit form is accepted for migration; the refreshed candidate must carry current provenance before it can pass merge verification.
- **Token, approval or PR API refusal:** fail visibly. There is no `|| true`, token fallback, automatic approval or auto-merge attempt. Keep existing token permissions and have a maintainer resolve the failure.

The workflow uses the existing default `GITHUB_TOKEN`. Do not treat generation success as evidence that PR checks executed. GitHub may suppress bot-created PR events or hold runs for explicit maintainer approval. A maintainer must inspect the actual PR head and its runs, approve the workflows where required, and wait for successful checks at that exact head. If no PR run exists, a maintainer can first verify the bot-only candidate and then close/reopen that same PR with their own GitHub identity, producing the human `reopened` event supported by the PR workflows. Recheck its number, state and exact head before doing so; never reopen an obsolete candidate. This does not replace workflow approval when GitHub requires it. Wait for the link/script and build checks plus quality/freeze checks on that exact PR head, then repeat current-base verification. Do not substitute a label, a main-branch run or a generation run for PR validation, and do not add a token to bypass policy.

Immediately before a manual squash merge, from a clean checkout whose authoritative inputs match current main:

```sh
# Read-only with respect to remote state; verification fetches exact refs locally.
node scripts/llms-mirror.js verify-merge <PR_NUMBER>
gh pr checks <PR_NUMBER> --repo 0xIntuition/intuition-docs
```

Verification prints the exact PR head, main SHA and input fingerprint. The maintainer must ensure the checks apply to that head, recheck main/head immediately at merge, and use an expected-head merge guard (for example `gh pr merge <PR_NUMBER> --squash --match-head-commit <VERIFIED_HEAD>`). An expected-head guard does **not** lock main. If source inputs advance, regenerate/reverify. Do not merge an obsolete candidate. No automated merge is implemented.

The read-only rules snapshot on 2026-12-08 showed an active require-PR/squash ruleset, deletion and force-push restrictions, but no required-status-check or strict-up-to-date rule for main. Therefore current-base verification is a point-in-time check, not atomic server-side enforcement against a last-moment main change. Stronger merge enforcement needs a separately authorized repository policy decision; this implementation changes no settings. Published site correctness is independent of this mirror timing, so raw GitHub bundles can lag the published site.

## Migration, rollout and future versions

Ship generator, build, source CI, mirror checks and publisher entry points together. Regenerate the six mirrors once with the new generator and preserve their existing endpoints. The first post-main run may replace the existing bot candidate using the legacy provenance migration check; it must not approve or merge it. Source PRs thereafter may omit mirror changes. Maintainers review/approve/check the mirror PR separately.

Before production rollout, the service owner must verify active provider, deployed branch, Node version, build command/failure handling, publish directory, cache invalidation, route precedence/content types and deployed revision through authorized provider metadata/artifacts. Match `llms-build.json` and all six downloaded artifact bytes with the same build's HTML/page Markdown. A preview or repository YAML alone is insufficient production evidence. On 2026-12-08, GitHub exposed Render PR preview records but no main deployment records; active production settings, cache/routing behavior and deployed source revision were not established. No manual deployment or external settings change accompanies this implementation.

For a future version, explicitly decide its source tree, route base, public bundle endpoints, canonical origin and date policy in the version registry, then update the inventory acceptance tests and migration plan together. Changing the navigation default must never silently change LLM version identity. Any root reassignment or alias set is a separate compatibility decision.
