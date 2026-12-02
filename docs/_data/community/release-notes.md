---
title: Release notes
sidebar_label: Release notes
description: Locate package release records, Core source history, and project release notes.
kind: reference
reader: ["app","agent","operator","plugin"]
packages: []
---

## December 2, 2026: ESM and CommonJS support

Twenty compiled libraries now publish both ESM and CommonJS builds. SDK and protocol are available as `@0xintuition/sdk@4.1.0` and `@0xintuition/protocol@4.1.0`; the other compiled libraries use the patch versions in the [version table](/docs/get-started/versions#package-pins). The specification-only `@0xintuition/iid-spec@0.1.0` is unchanged.

- **Keep existing imports or use `require()`.** Public V2 APIs and subpaths are preserved, including focused imports such as `primitives/anchor` and `sdk/actions`.
- **Resolve types in both formats.** Packages include ESM `.d.ts` and CommonJS `.d.cts` declarations, plus `typesVersions` mappings for TypeScript's older `node10` resolution mode.
- **Share module identity on newer Node versions.** Node 20.19+ and 22.12+ use `module-sync` to load the same ESM module instance through `import` and `require()`. Earlier supported runtimes use the separate CommonJS build.
- **Load the parser from CommonJS.** Its CommonJS build includes the ESM-only `multiformats` dependency. The CLI library also supports both formats; its executable remains ESM.

React's `require()` support needs Node 20.19+ / 22.12+ because wagmi is ESM-only. Earlier supported runtimes can load React through ESM. Mixing both formats on those earlier runtimes can produce separate class identities. See the full [compatibility reference](/docs/reference/compatibility#runtime-requirements).

Update direct dependencies to the [exact install pins](/docs/build/install) and commit the resulting lockfile. These are compatibility improvements within V2; V1 integrations still follow the [migration guide](/docs/get-started/migrate-from-v1). Core's pinned source and contract artifact versions are unchanged.

Sources: [module-format contract](https://github.com/0xIntuition/packages/blob/ccae0f0d0277cddd8490b72c49d3771866e7ffea/docs/release.md#module-formats) · [release plan](https://github.com/0xIntuition/packages/blob/ccae0f0d0277cddd8490b72c49d3771866e7ffea/release-plan.json) · [publication records](/intuition-release.json).

## Find a library release

V2 names a documentation generation. Each of the 21 packages it covers has its own npm version. To check which version a guide uses, look up the package by name in the version table. The pinned release plan lists the 20 updated compiled libraries in dependency order. [Versions and release status](/docs/get-started/versions) · [Package release plan](https://github.com/0xIntuition/packages/blob/ccae0f0d0277cddd8490b72c49d3771866e7ffea/release-plan.json)

For the record behind a pin, find the package in the release manifest. Its `version` and `source` identify the documented code. Under `registry`, `npm` links to that specific published version, `gitHead` identifies its publication source commit and `publishedAt` dates the npm publication. The 20 compiled package records are dated December 2, 2026; the unchanged specification package retains its November 12 publication record. Documentation changes have their own publication timeline. [Release manifest](/intuition-release.json)

## Trace a change in Core

Core users fork the repository and build its services from source. Compare your checkout with the commit listed in the Core releases guide. The changelog at that commit separates unreleased changes from the earlier release candidate. A dated entry describes what shipped at that time. [Core releases](/docs/core/releases) · [Pinned Core changelog](https://github.com/0xIntuition/intuition-core/blob/a402f880600f92969dc8fb013ca0f69fc9a02420/CHANGELOG.md)

## Project release notes

The standalone project release-notes page currently contains an introduction. For a specific library version or Core change, use the package record or Core history above. [Project release notes](/release-notes)
