---
title: "Conformance and test vectors"
sidebar_label: "Conformance and test vectors"
description: "Choose a conformance class, run the 170 published test vectors against your implementation and know what the version number promises."
kind: reference
reader: ["app", "agent", "plugin"]
packages: ["@0xintuition/iid", "@0xintuition/iid-spec"]
---

You can implement the specification in any language. Decide which conformance class you need, implement the matching chapters and check your code against the published test vectors. A conforming implementation must produce byte-identical results to every other one, because that is the property the whole specification exists to guarantee. [IID spec §1.3](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/01-conformance.md#13-conformance-classes)

## Conformance classes

| Class | What it does | Implements |
| --- | --- | --- |
| **Validator** | Decides whether a string is a valid IID. It must reject an unregistered scheme even when the string is otherwise well-formed. | [Grammar](/docs/identifier/grammar), the scheme registry and each scheme's canonical-form check |
| **Canonicalizer** | Turns raw input into the canonical value. It must be a pure, idempotent function, with no network, clock or locale, and must match the published vectors exactly. | Each scheme's canonicalization algorithm |
| **Deriver** | Chooses the identifier for an entity and computes `gen1` values. | [Identity ladders](/docs/identifier/entity-types), [NORM-1](/docs/identifier/normalization) and [`gen1`](/docs/identifier/gen1) |

Consuming IIDs is a deliberately lower bar than producing them. An application that only reads and compares IIDs needs a validator. An importer that mints atoms needs a deriver. [IID spec §1.3.3](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/01-conformance.md#133-conforming-deriver)

## Run the test vectors

The test vectors are normative. If a vector and the prose disagree, that is a defect to report. Neither takes automatic precedence. [IID spec §1.4](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/01-conformance.md#14-test-vectors)

`test-vectors.json` contains 170 vectors across the 26 schemes: 100 accepted inputs and 70 inputs that must be rejected. Each vector has this shape.

| Field | Meaning |
| --- | --- |
| `scheme` | The scheme whose canonicalizer runs. |
| `input` | The raw value to canonicalize. |
| `canonical` | The expected canonical value, or `null` if the input must be rejected. |
| `reason` | Present on rejections. It explains why the input is invalid. |

For each vector, run your canonicalizer on `input`. Compare the result byte for byte with `canonical`, or check that your code rejects the input when `canonical` is `null`. The file is generated from the scheme documents, which remain normative. Do not edit it by hand. [Test vectors](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/test-vectors.json) · [Writing an implementation](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/implementations.md#writing-an-implementation)

`registry.json` is the machine-readable export of the scheme and entity-type registries. Embed it to obtain each scheme's class, tier, typing and value shape, and each entity type's ladder. [Registry export](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/registry.json)

The `gen1` vectors check only the value shape. To check a deriver, also reproduce the worked derivation in [The gen1 scheme](/docs/identifier/gen1).

<AgentPrompt goal="Implement and test a canonicalizer for one scheme">

```text
Goal: implement a canonicalizer for one IID scheme and prove it against the published test vectors.
Read https://www.docs.intuition.systems/docs/identifier/conformance.md, https://www.docs.intuition.systems/docs/identifier/grammar.md and https://www.docs.intuition.systems/docs/identifier/schemes.md.
Scheme: [for example isrc or doi]. Follow the scheme document linked from the catalog, not memory.
Write a pure function with no network, clock or locale input. It returns the canonical IID or a rejection.
Fetch test-vectors.json from the specification repository at the revision these docs pin, and run every vector for the scheme.
Accepted inputs must match the canonical value byte for byte. Rejected inputs must be rejected.
Report the pass count, any failing vectors and the checks you actually ran.
```

</AgentPrompt>

## How the specification checks itself

The repository runs `node scripts/check.mjs` in CI on every push to `main` and every pull request. The script needs no dependencies. It checks that the registry parses and every scheme rung names a registered scheme, that relative links resolve, that the vectors are current with the scheme documents, that every vector passes against the specification site's canonicalizers, and that counts agree across documents. It does not replace verification against the reference implementation. [Check script](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/scripts/check.mjs)

## Implementations

| Implementation | Language | Conformance | Role |
| --- | --- | --- | --- |
| [`@0xintuition/iid`](/docs/reference/packages/iid) | TypeScript | Validator, canonicalizer, deriver | Reference implementation. Every vector runs against it. |
| [`@0xintuition/classifications`](/docs/reference/packages/classifications) | TypeScript | Deriver | Declares each entity type's ladder and builds atom data for Intuition. |

The specification's implementation notes record any disagreement between the reference implementation and the specification. None is recorded at the pinned revision. Two limits are noted separately: `url` percent-encoding relies on a WHATWG-conformant URL parser, and some ladder rungs cannot fire until upstream data supplies their fields. To list your implementation, open a pull request against the specification repository. [Implementations](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/implementations.md) · [Implementation notes](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/implementation-notes.md)

The published `@0xintuition/iid-spec` package carries a copy of the specification with pre-publication amendments, such as additional provider schemes. Implement the canonical chapters, and use the package documents to predict what the published library accepts. The [scheme catalog](/docs/identifier/schemes) lists the differences.

## Versioning and stability

The specification uses `MAJOR.MINOR.PATCH`. [IID spec §1.5](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/01-conformance.md#15-versioning)

| Release | Contains |
| --- | --- |
| PATCH | Editorial clarifications only. |
| MINOR | A new scheme, a new entity type or `gen1` rung, a ladder reorder or a tier change. |
| MAJOR | A grammar change. |
| Never | A change to a ratified scheme's canonicalization, or to NORM-1. A replacement ships under a new name. |

Five things are frozen permanently: the grammar, each scheme's canonicalization, NORM-1 and its step order, the `gen1` preimage and hash, and rung tags. Which schemes and entity types exist, the order of rungs and the openness tiers can change in MINOR releases. **A ladder reordering never invalidates an identifier that was already minted.** [IID spec §1.5.1](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/01-conformance.md#151-stability-guarantees)

The current release is 0.1.0, a draft published on August 11, 2026. Its grammar, class system, NORM-1, `gen1` and representation profiles are stable and in production use within Intuition. [Changelog](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/CHANGELOG.md)

## Related

- [Governance and contributing](/docs/identifier/governance) explains how to report a defect found while implementing.
- [iid package reference](/docs/reference/packages/iid) lists the reference implementation's entry points.

<AppliesTo />
