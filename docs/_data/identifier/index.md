---
title: "Intuition Identifier"
sidebar_label: "Intuition Identifier"
description: "Learn what the Intuition Identifier specification defines, how its parts fit together, and where to start implementing or contributing."
kind: concept
reader: ["app", "agent", "operator", "plugin"]
packages: ["@0xintuition/iid-spec", "@0xintuition/iid"]
---

The Intuition Identifier (IID) is an identifier you **compute** rather than **request**. Take the facts you have about a thing, run them through the published procedure and you get a string such as `int:isbn:9780684832722`. Anyone else with the same facts gets the same string, without a registry to ask and without coordinating with you. The specification states the requirement directly: two independent actors working from the same facts must derive byte-identical identifiers. [IID spec §0.1](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/00-overview.md#01-purpose)

The IID is the identity layer of Intuition. It decides how atoms are named so that contributions from independent applications converge on the same entity instead of scattering across near-duplicates. It is published as a standalone, MIT-licensed specification because any system that accepts descriptions of the world from more than one source has the same problem. [Specification repository](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/README.md)

## Anatomy of an IID

Every IID has three parts separated by the first two colons.

| Part | Example | Meaning |
| --- | --- | --- |
| Prefix | `int` | Always `int`. It marks the string as an Intuition Identifier. |
| Scheme | `isbn` | The registered kind of identifier. The scheme owns the rules for valid values and their canonical spelling. |
| Value | `9780684832722` | The canonical value. A generic parser treats it as opaque, even when it contains further colons. |

| IID | What it names |
| --- | --- |
| `int:isbn:9780684832722` | One edition of one book, through a registered authority |
| `int:wd:Q25188` | The film *Inception*, through its Wikidata item |
| `int:caip10:eip155:1:0xd8da6bf26964af9d7eed9e03e53415d37aa96045` | An Ethereum account, through its own address |
| `int:gen1:movie:r4:fb681afe7d438cad73ae90a70f1cc55a` | The facts "Inception, 2010" for a movie, derived because no stronger identifier was supplied |

The strength of each identifier is visible in its scheme. A registry-backed ISBN and a hash derived from a title are both valid IIDs. Only the first is unique by construction. [IID spec §3.2](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/03-identity-classes.md#32-the-three-classes)

## Design principles

The specification rests on five tenets. Every rule in the later chapters follows from one of them. [IID spec §0.3](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/00-overview.md#03-design-tenets)

1. **Hashing does not create identity.** A hash preserves whatever uniqueness its input had. Hashing the name "Nirvana" yields one string for every band with that name.
2. **Ambiguity must be honest.** When the facts cannot tell two things apart, their identifiers collide. The specification never invents a disambiguator.
3. **Identity inputs are intrinsic.** An identifier never includes the free-text name of a related entity, such as an album's artist.
4. **Canonicalization is pure and offline.** No network, clock, locale, configuration or randomness. Lookups such as following redirects belong to enrichment, before derivation.
5. **Rules are frozen and versions are additive.** A ratified rule is never edited. Improvements ship as new schemes or a new derivation version.

The specification governs **identity, not interpretation**. It fixes which string names a thing. Which vocabulary an application maps that thing into, and how it renders or reasons about it, stays with each application. [IID spec §0.2](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/00-overview.md#02-scope)

## How the IID fits into Intuition

An IID names an entity. An atom stores bytes, and its atom ID is derived from all of those bytes. A bare anchor atom stores only the IID text. A richer atom embeds the same IID inside a JSON payload. Both carry one IID, but they have different atom IDs. Compare IIDs to find atoms about the same entity, and compare atom IDs to find the same atom. See [The Intuition Identifier](/docs/concepts/iid) and [Representation profiles](/docs/concepts/representation-profiles).

An IID is **a claim of identity, not a certificate**. Anyone can create an atom carrying any IID, including the wrong ISBN for a book. Correctness is established above this layer, the same way as every other claim in Intuition: through attestation and stake. [IID spec §0.4](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/00-overview.md#04-the-core-claim-stated-precisely)

Deterministic identifiers collapse most duplicates automatically. Two correct identifiers from different schemes, such as a Wikidata item and an ISNI for the same band, still produce two atoms. A `sameAs` claim joins them, and applications decide which claims to accept. See [sameAs and identity linking](/docs/concepts/same-as). [IID spec §8.2](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/08-equivalence.md#82-three-layers)

## Explore the specification

| You want to… | Read |
| --- | --- |
| Parse, validate or compare an IID | [Grammar and comparison](/docs/identifier/grammar) |
| Understand why some identifiers are stronger than others | [Identity classes and openness tiers](/docs/identifier/identity-classes) |
| Normalize text before hashing | [NORM-1 normalization](/docs/identifier/normalization) |
| Derive an identifier when no registry covers the thing | [The gen1 scheme](/docs/identifier/gen1) |
| Look up the rules for one scheme | [Scheme catalog](/docs/identifier/schemes) |
| Choose which identifier to mint for an entity type | [Entity types and identity ladders](/docs/identifier/entity-types) |
| Test an implementation against the published vectors | [Conformance and test vectors](/docs/identifier/conformance) |
| Propose a scheme, a ladder change or a fix | [Governance and contributing](/docs/identifier/governance) |

The concept pages show the same rules applied to Intuition data. [Schemes and canonical form](/docs/concepts/iid-schemes), [The identity ladder](/docs/concepts/identity-ladder), [Representation profiles](/docs/concepts/representation-profiles) and [The IID registry](/docs/concepts/iid-registry) each work through a recording example.

## Chapter map

Each chapter of the canonical specification has a home in these docs.

| Chapter | Topic | Covered in |
| --- | --- | --- |
| §0 Overview | Purpose, scope, tenets, the core claim | This page |
| §1 Conformance | Conformance classes, versioning, stability | [Conformance and test vectors](/docs/identifier/conformance) |
| §2 Grammar | Syntax, parsing, comparison | [Grammar and comparison](/docs/identifier/grammar) |
| §3 Identity classes | Classes A, B and C, openness tiers | [Identity classes](/docs/identifier/identity-classes) |
| §4 Normalization | The frozen NORM-1 algorithm | [NORM-1 normalization](/docs/identifier/normalization) |
| §5 Identity ladders | Selecting the identifier for an entity | [Entity types and identity ladders](/docs/identifier/entity-types) |
| §6 gen1 | Derived identifiers | [The gen1 scheme](/docs/identifier/gen1) |
| §7 Representation profiles | How much data travels with the IID | [Representation profiles](/docs/concepts/representation-profiles) |
| §8 Equivalence | Clustering and canonical election | [sameAs and identity linking](/docs/concepts/same-as) |
| §9 Registry governance | Admission, the freeze rule, change process | [Governance and contributing](/docs/identifier/governance) |

## Status and implementations

The specification is at **version 0.1.0, Draft**. The grammar, the class system, NORM-1, `gen1` and the representation profiles are stable and in production use within Intuition. Scheme canonicalization rules are frozen under the freeze rule. The specification has not been submitted to a standards body. [IID spec §1.6](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/01-conformance.md#16-status-of-this-document)

[`@0xintuition/iid`](/docs/reference/packages/iid) is the TypeScript reference implementation. It validates, canonicalizes and derives IIDs, and every published test vector runs against it. [`@0xintuition/iid-spec`](/docs/reference/packages/iid-spec) packages the specification text and registry data for code. The packaged copy carries pre-publication amendments, which the [scheme catalog](/docs/identifier/schemes) describes. These pages follow the canonical repository at the pinned revision in the [release manifest](/intuition-release.json). [Implementations](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/implementations.md)

<AppliesTo />
