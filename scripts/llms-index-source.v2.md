<!-- version-header -->

Start with the system overview and offline quickstart, then follow the guides for your integration. V2 packages and Intuition Core have distinct read, processing, and transaction boundaries. The complete V1 documentation remains available through the other-version index above.

- [llms-full.txt](https://www.docs.intuition.systems/llms-full.txt): Complete text of the shipped V2 pages
- [llms-medium.txt](https://www.docs.intuition.systems/llms-medium.txt): Condensed V2 page summaries with metadata

## Start here

- [Intuition V2](https://www.docs.intuition.systems/docs): Choose an application, agent, Core, or plugin development path
- [How the pieces fit](https://www.docs.intuition.systems/docs/get-started/how-it-fits): Understand the concept ladder, package layers, and Core services
- [Offline quickstart](https://www.docs.intuition.systems/docs/get-started/quickstart): Derive an IID, representation profile, and atom ID without a network connection
- [First on-chain write](https://www.docs.intuition.systems/docs/get-started/first-write): Create a testnet atom, deposit, and read the resulting position
- [Choose your packages](https://www.docs.intuition.systems/docs/get-started/choose-packages): Map your task to published packages and their references
- [Versions and release status](https://www.docs.intuition.systems/docs/get-started/versions): Check dual ESM/CommonJS releases, exact pins, source revisions, and installation hazards
- [Migrate from V1](https://www.docs.intuition.systems/docs/get-started/migrate-from-v1): Compare APIs and locate replacement pages

- [Governance](https://www.docs.intuition.systems/docs/contracts/governance): Understand veTRUST vetoes, timelocks, and retained multisig powers

## Learn the model

- [Concept map](https://www.docs.intuition.systems/docs/concepts): Follow the reading order and distinguish identity, meaning, processing, and writes
- [Representation profiles](https://www.docs.intuition.systems/docs/concepts/representation-profiles): Separate canonical profile rules, current builder behavior, and companion metadata
- [Protocol writes](https://www.docs.intuition.systems/docs/concepts/protocol-writes): Understand plans, signing, submission, receipts, and indexing

## Build an integration

- [Build guides](https://www.docs.intuition.systems/docs/build): Choose a task from setting up a network to querying your Core node
- [Install packages](https://www.docs.intuition.systems/docs/build/install): Select exact package versions, ESM or CommonJS setup, and required peers
- [Creation Profiles](https://www.docs.intuition.systems/docs/build/creation-profiles): Inspect classification fields and build typed atom payloads
- [Classify and enrich](https://www.docs.intuition.systems/docs/build/classify-enrich): Compose bounded processing and handle partial results
- [Action plans](https://www.docs.intuition.systems/docs/build/action-plans): Prepare transaction envelopes before execution
- [Query Core](https://www.docs.intuition.systems/docs/build/query-core): Read indexed data through the source-built Core Query API
- [The SDK read client](https://www.docs.intuition.systems/docs/build/read-with-sdk): Understand why the hosted V1 client is not a V2 read path
- [Worked examples](https://www.docs.intuition.systems/docs/examples): Follow complete projects for creation forms, predicate selection, identity linking, React applications, Core queries, and a music catalog
- [Music catalog](https://www.docs.intuition.systems/docs/examples/music-catalog): Build synthetic identities, predicates, triples, and processing results offline

## Build with agents or extend processing

- [Build with AI agents](https://www.docs.intuition.systems/docs/agents): Follow the reading and verification contract before preparing actions
- [Docs for agents](https://www.docs.intuition.systems/docs/agents/docs-for-agents): Fetch individual Markdown pages or a version-specific bundle
- [Prepare transactions with the CLI](https://www.docs.intuition.systems/docs/agents/cli): Encode calldata for a human to review
- [Agent skills](https://www.docs.intuition.systems/docs/agents/skills): Install the intuition and erc8004-agent-layer contract-level skills for V1 and V2
- [Write a classification plugin](https://www.docs.intuition.systems/docs/core/classification-plugin): Implement and test a classifier and wire it into a Core source fork

## Operate Intuition Core

- [Intuition Core](https://www.docs.intuition.systems/docs/core): Trace chain events into the node’s graph and Query API
- [Run a node](https://www.docs.intuition.systems/docs/core/run-a-node): Build the pinned source and verify its indexing scope
- [Enrichment providers](https://www.docs.intuition.systems/docs/core/enrichment-providers): Choose a provider and interpret partial results
- [Write an enrichment plugin](https://www.docs.intuition.systems/docs/core/enrichment-plugin): Attach artifacts with an injected transport and test failure paths

## Smart contracts and the Intuition Identifier

- [Smart contracts](https://www.docs.intuition.systems/docs/contracts): Map every contract on Intuition and Base, its upgrade path and its artifacts
- [MultiVault](https://www.docs.intuition.systems/docs/contracts/multivault): Create terms, deposit and redeem by curve, approve delegates, batch calls and trace fees
- [Bonding curves](https://www.docs.intuition.systems/docs/contracts/bonding-curves): Look up registered curve IDs, pricing formulas and dynamic-fee curve steps
- [Atom wallets](https://www.docs.intuition.systems/docs/contracts/atom-wallets): Find an atom's smart account, collect its deposit fees and claim ownership
- [TRUST token](https://www.docs.intuition.systems/docs/contracts/trust-token): Distinguish TRUST on Base, native TRUST and WTRUST, and bridge between chains
- [TrustBonding](https://www.docs.intuition.systems/docs/contracts/trust-bonding): Lock WTRUST, compute epoch rewards from utilization and claim in time
- [Emissions](https://www.docs.intuition.systems/docs/contracts/emissions): Compute any epoch's emissions and follow the mint, bridge, claim and reclaim flow
- [FeeProxy](https://www.docs.intuition.systems/docs/contracts/fee-proxy): Register as an affiliate and earn a fee on routed deposits and creations
- [Periphery contracts](https://www.docs.intuition.systems/docs/contracts/periphery): Find the bridge, swap router and emissions automation contracts
- [Deployments](https://www.docs.intuition.systems/docs/contracts/deployments): Look up every contract address by chain
- [Intuition Identifier](https://www.docs.intuition.systems/docs/identifier): Read the IID specification overview and chapter map
- [IID grammar](https://www.docs.intuition.systems/docs/identifier/grammar): Parse, validate and compare an IID string
- [Entity types and identity ladders](https://www.docs.intuition.systems/docs/identifier/entity-types): Choose the identifier to mint for each of the 36 entity types
- [The gen1 scheme](https://www.docs.intuition.systems/docs/identifier/gen1): Derive and reproduce a Class C identifier
- [Conformance and test vectors](https://www.docs.intuition.systems/docs/identifier/conformance): Check an implementation against the 170 published vectors

## Look up an API or get help

- [Reference](https://www.docs.intuition.systems/docs/reference): Find packages, contracts, networks and definitions
- [Core Query API](https://www.docs.intuition.systems/docs/reference/core-query-api): Look up graph operations, access requirements and responses
- [Atom services API](https://www.docs.intuition.systems/docs/reference/atom-services-api): Process an input without persisting its output
- [IID schemes](https://www.docs.intuition.systems/docs/identifier/schemes): Look up identifier namespaces and normalization examples
- [Predicates](https://www.docs.intuition.systems/docs/reference/predicates): Find a relationship by name and atom ID

- [Packages by layer](https://www.docs.intuition.systems/docs/reference/packages): Inspect all 21 packages, their runtime graph, and public entry points
- [SDK API reference](https://www.docs.intuition.systems/docs/reference/sdk): Read declarations generated from the pinned package source
- [Networks](https://www.docs.intuition.systems/docs/reference/networks): Look up chain IDs, RPC endpoints, explorers and the testnet faucet
- [Compatibility](https://www.docs.intuition.systems/docs/reference/compatibility): Check the package, peer, contract, and Core compatibility boundaries
- [Community](https://www.docs.intuition.systems/docs/community): Get help and connect with the Intuition community
- [Release notes](https://www.docs.intuition.systems/docs/community/release-notes): Trace a change to its package release or Core revision
- [Contribute to the docs](https://www.docs.intuition.systems/docs/community/contributing): Update a source region, sync the example and verify the page

## Optional
