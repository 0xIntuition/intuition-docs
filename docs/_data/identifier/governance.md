---
title: "Governance and contributing"
sidebar_label: "Governance and contributing"
description: "Propose a scheme or ladder change, report an ambiguity, and learn how the freeze rule keeps every minted identifier stable."
kind: reference
reader: ["app", "agent", "plugin"]
packages: []
---

The Intuition Identifier is an open, MIT-licensed specification shaped by the people who implement it. Anyone can report a defect, propose a scheme or change a ladder. One thing is closed to change: a ratified canonicalization rule. Improvements are always additive, so an identifier minted today still means the same thing in every future version. [Governance](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/GOVERNANCE.md)

## The freeze rule

**Once ratified, a scheme's canonicalization rules are frozen. They are never edited in place.** The specification calls this its strictest and least negotiable rule. If two implementations disagreed about whether an old identifier was canonical, contributions made years apart would stop converging. [IID spec §9.3](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/09-registry-governance.md#93-the-freeze-rule)

Bugs are frozen too. A defect in a ratified rule is recorded in the implementation notes, and the fix ships as a successor: a new or versioned scheme name, NORM-2 with `gen2`, or `gen2` for a preimage or hash change.

A scheme can be **deprecated** when its registry shuts down or its licensing changes. It is removed from ladders, but it is never removed from the registry, and validators continue to accept existing identifiers. [IID spec §9.6](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/09-registry-governance.md#96-deprecating-a-scheme)

## How changes are decided

| Change | Process | Version |
| --- | --- | --- |
| Editorial clarification | One maintainer approval | PATCH |
| New scheme | Review for at least 14 days and two approvals | MINOR |
| New entity type or `gen1` rung | Review for at least 14 days and two approvals | MINOR |
| Ladder reorder | Review for at least 14 days and two approvals | MINOR |
| Tier reassignment | Licensing evidence and two approvals | MINOR |
| Deprecation | Review for at least 30 days | MINOR |
| Grammar change | Maintainer consensus and public comment for at least 30 days | MAJOR |
| Editing a ratified canonicalization | Not permitted | — |

Silence is not consent for a normative change. When maintainers disagree, they argue against the design tenets and decide by simple majority, and the losing position is recorded. One maintainer per release acts as editor and owns the changelog and version tags. [How changes are decided](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/GOVERNANCE.md#how-changes-are-decided)

## Propose a scheme

A candidate scheme must meet all three admission criteria. [IID spec §9.2](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/09-registry-governance.md#92-admission-criteria)

1. **Stable, non-recycled identifiers.** They come from an open or de-facto registry, or from an intrinsic natural key. A registry that reassigns identifiers is disqualified.
2. **No restrictive licensing** on storing or republishing the values.
3. **Deterministic, offline canonicalization.**

To propose one, follow these steps. [IID spec §9.4](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/09-registry-governance.md#94-adding-a-scheme)

1. Check the rejected list below and the three criteria. Opening a **Scheme proposal** issue first is encouraged.
2. Copy the [scheme template](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/schemes/TEMPLATE.md). Specify what the scheme identifies, its grammar, ordered canonicalization steps, validation, class, tier and typing.
3. Provide at least five test vectors, including at least two rejections. Verify every vector. Never invent a hash value.
4. State where the scheme belongs in each relevant ladder.
5. Update the scheme index and `registry.json`, then open a pull request.

On merge the scheme's rules freeze and the specification takes a MINOR version. New schemes are additive only.

| Rejected candidate | Reason |
| --- | --- |
| Google Place ID | Restrictive licensing |
| OpenStreetMap element IDs | Identifiers are not stable |
| ENS names | Names are transferable, so they can be reassigned |
| Raw latitude and longitude | Observer-dependent. The `geo` scheme replaces them. |
| ISTC | The registry is defunct |
| Social handles as primary identifiers | Handles can be reassigned. They remain available as the weak form of `acct`. |

[IID spec §9.5](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/09-registry-governance.md#95-rejected-schemes)

## Propose a ladder change or entity type

Edit the entity type's document and `registry.json`, and justify the order against the [class ranking](/docs/identifier/identity-classes). A new `gen1` recipe takes the next unused tag. Never renumber an existing tag. Recipe fields must respect the rules in [Entity types and identity ladders](/docs/identifier/entity-types), so no related-entity names, personal data or network-dependent values. The **Ladder change** issue template collects the justification and evidence. [Contributing](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/CONTRIBUTING.md#3-propose-a-ladder-change-or-a-new-entity-type)

## Report a defect

**Ambiguity is a defect.** If the specification leaves you guessing while implementing it, open an issue with the **Spec defect** template. State where the text is, what it says, what is ambiguous and a suggested resolution. [Contributing](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/CONTRIBUTING.md#1-report-a-spec-defect)

Some ambiguities are security-relevant: anything that could make two conforming implementations disagree on validity, equality or derivation. If public disclosure would put implementers at risk, report it privately through GitHub's private vulnerability reporting on the specification repository. Maintainers acknowledge reports within seven days. The resolution is an erratum, guidance for implementers and, if needed, a versioned successor, never an in-place patch. Report vulnerabilities in the `@0xintuition/iid` code to that code's repository. [Security policy](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/SECURITY.md)

## Pull request expectations

Keep one logical change per pull request. A normative change states its version impact. Ratification is the merge plus a version tag. Contributions are licensed under MIT, with no contributor license agreement. [Pull request expectations](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/CONTRIBUTING.md#pull-request-expectations)

## Related

- [Conformance and test vectors](/docs/identifier/conformance) explains the version numbers and stability guarantees.
- [Scheme catalog](/docs/identifier/schemes) lists the ratified schemes.
- [Entity types and identity ladders](/docs/identifier/entity-types) lists open proposals that need an owner.
