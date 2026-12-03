---
title: "Entity types and identity ladders"
sidebar_label: "Entity types and ladders"
description: "Look up the ratified entity types, what each one identifies and the ordered ladder of identifiers it mints from."
kind: reference
reader: ["app", "agent", "plugin"]
packages: ["@0xintuition/iid-ladder", "@0xintuition/classifications"]
---

An identity ladder tells you which identifier to mint for a kind of thing. Each entity type declares one ladder: an ordered list of rungs, strongest first. You mint from the highest rung whose facts you have and that produces a valid value. The registry ratifies 36 entity types. [IID spec §5.1](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/05-identity-ladders.md#51-definition)

## Select an identifier

Walk the rungs in order and stop at the first one that fires. [IID spec §5.2](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/05-identity-ladders.md#52-selection-algorithm)

1. For a **scheme rung**, extract the raw value from its source field. If the value is missing, or the scheme's canonicalization rejects it, skip to the next rung. Otherwise return `int:<scheme>:<value>`.
2. For a **`gen1` rung**, apply [NORM-1](/docs/identifier/normalization) to every recipe field. If any field is missing or empty, skip to the next rung. Otherwise [derive the `gen1` IID](/docs/identifier/gen1).
3. If no rung fires, return nothing. The specification never invents an identifier.

An invalid value skips its rung rather than failing the derivation. Selection is deterministic, including which rung is chosen. Rung order follows the [class and tier ranking](/docs/identifier/identity-classes).

**Exactly one IID is embedded in an atom's data at mint: the primary.** Other identifiers you know about travel as `sameAs` evidence in the payload or as later equivalence claims. If you discover a stronger identifier after minting, mint a new atom with it and link the two. Never rewrite the existing atom. [IID spec §5.3](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/05-identity-ladders.md#53-one-identifier-per-atom) · [IID spec §5.4](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/05-identity-ladders.md#54-upgrades)

## Identify the right level

Each entity type states what it identifies. Two entities at different levels must never be merged, even when they share a title. [IID spec §5.5](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/05-identity-ladders.md#55-abstraction-levels)

- A `book` is the work. An ISBN names one edition, so editions of the same work are linked through equivalence.
- Music has three levels: `music-group` for the artist, `music-album` for the release group and `music-recording` for one recorded performance. A composition is identified by ISWC and is a different entity from its recordings.
- A `company`, a `brand`, a `local-business` and its premises are four separate types.
- `software` names a package without its version.

Scope belongs inside an identifier only when the child has no identity apart from its container. A podcast feed item is scoped to its feed through `rssitem`. A restaurant is not scoped by its chain. [IID spec §5.5.1](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/05-identity-ladders.md#551-the-scoped-identifier-litmus-test)

A rung never uses the name of a related entity, a value that depends on the observer, time or source, personal data as a disambiguator, or anything that needs a network lookup. A person's date of birth never enters an identity hash. [IID spec §5.6](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/05-identity-ladders.md#56-what-ladders-must-not-do)

## Entity type registry

Scheme rungs read from the entity's `sameAs` identifiers unless a source is shown. `gen1` rungs show their frozen tag and recipe fields. A tag names a recipe permanently and is not its position in the ladder. [Entity-type registry](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/README.md) · [Machine-readable registry](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/registry.json)

### Entity

| Entity type | Identifies | Ladder, strongest first |
| --- | --- | --- |
| [`person`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/person.md) | An individual human | `isni` › `wd` › `olid` › gen1 `r4` (`givenName`, `familyName`) › gen1 `r5` (`givenName`) |
| [`company`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/company.md) | A legal entity | `wd` › `url` › gen1 `r4` (`name`) |
| [`brand`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/brand.md) | A brand as a concept (instance businesses are local-business atoms) | `wd` › gen1 `r2` (`name`) |
| [`local-business`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/local-business.md) | One business at one place (instance level) | `wd` › gen1 `r2` (`name`, `geo7`) › gen1 `r4` (`name`) |
| [`location`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/location.md) | A named place or coordinate point | `wd` › `geo` › gen1 `r3` (`name`) |
| [`event`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/event.md) | An event occurrence | `wd` › `url` › gen1 `r3` (`name`, `startDate`) › gen1 `r4` (`name`) |
| [`thing`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/thing.md) | Anything not covered by a specific entity type (weakest IDs by design) | `wd` › `url` › gen1 `r3` (`name`) |

### Creative work

| Entity type | Identifies | Ladder, strongest first |
| --- | --- | --- |
| [`book`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/book.md) | The work; isbn identifies editions, bridged via equivalence | `isbn` › `olid` › `wd` › gen1 `r3` (`name`) |
| [`article`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/article.md) | An article | `doi` › `url` › gen1 `r3` (`headline`) |
| [`news-article`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/news-article.md) | A news story as published (URL-anchored) | `url` › `url` from `sameAs` › gen1 `r2` (`headline`, `datePublished`) › gen1 `r3` (`headline`) |
| [`dataset`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/dataset.md) | A dataset (version lineage out of ID scope) | `doi` › `url` › gen1 `r3` (`name`) |
| [`defined-term`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/defined-term.md) | A term within a term set | `termset` › gen1 `r2` (`name`) |
| [`review`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/review.md) | One review of one subject (relational entity) | `url` |
| [`comment`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/comment.md) | One comment on one subject (relational entity) | `url` |

### Media

| Entity type | Identifies | Ladder, strongest first |
| --- | --- | --- |
| [`image`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/image.md) | An image — byte identity first; url is a mutable manifestation fallback | `hash` › `url` › gen1 `r3` (`name`) |
| [`video-object`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/video-object.md) | A video — byte identity first; platform URLs are manifestation fallbacks | `hash` › `url` from `contentUrl` › `url` from `sameAs` › gen1 `r3` (`name`) |
| [`movie`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/movie.md) | A film (work level) | `wd` › `tmdb` › `imdb` › gen1 `r4` (`name`, `yearPublished`) › gen1 `r5` (`name`) |
| [`tv-series`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/tv-series.md) | The series (seasons and episodes are not modeled) | `wd` › `tmdb` › `imdb` › gen1 `r4` (`name`, `startYear`) › gen1 `r5` (`name`) |
| [`music-group`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/music-group.md) | An artist/band public identity | `isni` › `mbid` › `wd` › gen1 `r4` (`name`) |
| [`music-album`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/music-album.md) | The release-group (the album as a work) | `mbid` › `wd` › gen1 `r4` (`name`) |
| [`music-recording`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/music-recording.md) | The recording (isrc level; compositions are iswc territory) | `isrc` › `mbid` › gen1 `r3` (`name`) |
| [`podcast-series`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/podcast-series.md) | The show (feed level) | `podcastguid` from the feed's declared tag › `podcastguid` derived from the feed URL › `url` › gen1 `r3` (`name`) |
| [`podcast-episode`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/podcast-episode.md) | One feed item (manifestation) — the episode-work is the equivalence cluster over feed items | `rssitem` › `url` › gen1 `r3` (`name`, `datePublished`) › gen1 `r4` (`name`) |

### Product

| Entity type | Identifies | Ladder, strongest first |
| --- | --- | --- |
| [`product`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/product.md) | The product model (not individual units) | `gtin` › gen1 `r2` (`name`) |
| [`service`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/service.md) | A service offering | `url` › gen1 `r2` (`name`) |

### Web

| Entity type | Identifies | Ladder, strongest first |
| --- | --- | --- |
| [`web-page`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/web-page.md) | A page at a canonical URL | `url` |
| [`web-site`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/web-site.md) | A site (origin level) | `url` |
| [`job-posting`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/job-posting.md) | One posting | `url` › gen1 `r2` (`title`, `datePosted`) › gen1 `r3` (`title`) |
| [`social-media-account`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/social-media-account.md) | An account on a platform (the person behind it is a separate atom) | `acct` strong form (platform user ID) › `acct` weak form (`@handle`) |
| [`social-media-posting`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/social-media-posting.md) | One post | `url` › gen1 `r2` (`textHash`) |

### Blockchain

| Entity type | Identifies | Ladder, strongest first |
| --- | --- | --- |
| [`ethereum-account`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/ethereum-account.md) | An EOA/keypair (pinned to eip155:1 — one keypair across all EVM chains) | `caip10` |
| [`ethereum-erc20`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/ethereum-erc20.md) | A token asset on a chain | `caip19` |
| [`ethereum-smart-contract`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/ethereum-smart-contract.md) | A deployed contract | `caip10` |

### Software

| Entity type | Identifies | Ladder, strongest first |
| --- | --- | --- |
| [`software`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/software.md) | The package/project, version-free | `purl` › `url` › gen1 `r3` (`name`) |
| [`software-application`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/software-application.md) | An end-user application | `url` › gen1 `r4` (`name`) |
| [`mobile-application`](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/entity-types/mobile-application.md) | A mobile app per store ecosystem | `appid` › `url` › gen1 `r3` (`name`, `operatingSystem`) |

Eight types have no `gen1` fallback: `review`, `comment`, `web-page`, `web-site`, `social-media-account`, `ethereum-account`, `ethereum-erc20` and `ethereum-smart-contract`. Without one of their identifiers, derivation returns nothing. The registry once included `aggregate-rating`. It was withdrawn and is modeled as a claim instead.

## Open proposals

Several ladders have documented gaps waiting for a contributor. See [Governance and contributing](/docs/identifier/governance) to pick one up.

| Entity type | Proposal |
| --- | --- |
| `movie`, `tv-series` | Add an `eidr` rung above `tmdb`. |
| `software-application` | Add `purl` and `appid` rungs above `url`. |
| `review` | Add a `gen1` recipe over the reviewed item's IID and a hash of the review body, once IID-typed reference fields exist. |
| `comment` | Add a `gen1` recipe over the subject's IID, a text hash and the creation date, once IID-typed reference fields exist. |
| `local-business` | Capture latitude and longitude so the `geo7` rung can fire. |
| `social-media-account` | Capture `platformUserId` more widely so the strong `acct` form is available. |

The ladder order can change in a MINOR release, but existing identifiers never change, because rung tags are frozen. The registry describes how to name entities. It does not prescribe an ontology for applications that consume them. [IID spec §1.5.1](https://github.com/0xIntuition/intuition-identifier/blob/3e593247c0e7cb168b37368937167ed146d3868a/spec/01-conformance.md#151-stability-guarantees)

## Related

- [The identity ladder](/docs/concepts/identity-ladder) walks the recording ladder with three catalog rows.
- [Classifications](/docs/concepts/classifications) shows how a classification selects the fields to collect and the ladder to use.
- [Creation profiles](/docs/build/creation-profiles) builds atom data from a classification.

<AppliesTo />
