---
title: "Audits"
sidebar_label: "Audits"
description: "Find the audit reports, scope and reviewed revisions for the Intuition contracts."
kind: reference
reader: ["app", "agent", "operator", "plugin"]
packages: []
---

Use the report that covers the component and revision you are evaluating. Each report below is linked from a pinned commit of the contract repository. The revisions examined by the auditors are listed separately.

| Review | Scope and reviewed revision |
| --- | --- |
| [Diligence — Intuition Core v1.1.0 Upgrade (PDF)](https://github.com/0xIntuition/intuition-contracts-v2/blob/1346baba80415bb26a4ab7933f016ffad51708ca/audits/Diligence-Audit-Report-3.pdf) | September 2026. The Intuition Core v1.1.0 upgrade, which is the version running on mainnet. The report was added to the repository after the pinned source tree, so it is linked from the later commit `1346baba80415bb26a4ab7933f016ffad51708ca`. The `src/` tree at that commit is identical to the pinned tree. Check the report's scope section for the reviewed revision. |
| [Diligence — TRUST Token, Bonding and Emissions (PDF)](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/audits/Diligence-Audit-Report-1.pdf) | September 2025. The TRUST token, TrustBonding and the Base, Core and Satellite emissions controllers in the core contracts repository at `8b1a8f5a3dc6ad8365c73f4cec46fcd08c38bcca`. Section 2 lists files reviewed and files consulted for context. |
| [Diligence — MultiVault v2 (PDF)](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/audits/Diligence-Audit-Report-2.pdf) | September 2025. MultiVault, bonding curves and migration contracts in the core contracts repository at `2bb93d259c33d6d32843655ff936efc6bec421a9`. Appendix 1 lists the files and their hashes. |
| [Code4rena — Intuition Smart Contract Security Assessment (PDF)](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/audits/CodeArena-audit-report-April-2026.pdf) | March 4–9, 2026. The scope section identifies five Solidity contracts from two repositories, core contracts at `ef69071aaacb7ee6fec91267c9b2904aff0352e6` and periphery at `b026521fe26db8249cd0795b62ec480fd8c848e8`. The PDF includes the subsequent mitigation review. |

## Earlier and internal reviews

- **Trail of Bits, March 2024.** It reviewed the first-generation contracts in the separate `intuition-contracts-v0.1` repository. It does not cover the current code. [Summary report (PDF)](https://github.com/0xIntuition/intuition-contracts-v0.1/blob/af91a87722ce129a7e0095de376a9d80773d9c47/audits/tob/Intuition%20Summary%20Report%20-%20ToB%20Audit%201.pdf) · [Report with fix review (PDF)](https://github.com/0xIntuition/intuition-contracts-v0.1/blob/af91a87722ce129a7e0095de376a9d80773d9c47/audits/tob/Intuition%20-%20Smart%20Contracts%20-%20Summary%20Report%20with%20Fix%20Review%20Appendix.pdf)
- **Internal review rounds for v1.1.0.** The team's own review rounds for the upgrade are published alongside the external reports. [Internal audits](https://github.com/0xIntuition/intuition-contracts-v2/tree/1346baba80415bb26a4ab7933f016ffad51708ca/audits/internal-audits/v1.1.0)

## Match a report to a deployment

For a [deployment](/docs/contracts/deployments), identify the implementation and compare its revision and files with the report's scope. An upgrade after the review can change the code reached through the same address.
