---
title: "Smart contracts"
sidebar_label: "Overview"
description: "Map every Intuition contract, from MultiVault and the curves to TRUST, bonding, emissions, FeeProxy and governance."
kind: reference
reader: ["app", "agent", "operator"]
packages: ["@0xintuition/protocol", "@0xintuition/periphery", "@0xintuition/deployments"]
---

Intuition's contracts are spread across two chains. The knowledge graph lives on **Intuition mainnet** (chain 1155), an L3 whose gas token is TRUST. There, MultiVault records atoms and triples and holds the stake behind them. The TRUST token and its supply schedule live on **Base** (chain 8453). A bridge connects the two chains, and governance controls upgrades and parameters on each.

Everything here is open to integrate with. You can create and stake through MultiVault, earn fees as an atom wallet owner or as a FeeProxy affiliate, and lock TRUST for rewards and veto weight.

## How the contracts fit together

```mermaid
flowchart TB
  subgraph Base["Base · chain 8453"]
    TRUST[Trust ERC-20]
    BEC[BaseEmissionsController]
    HUB[MetaERC20Hub · TRUST]
    BEC -->|mints| TRUST
  end
  subgraph L3["Intuition mainnet · chain 1155"]
    FP[FeeProxy] -->|forwards| MV[MultiVault]
    MV -->|prices| REG[BondingCurveRegistry]
    REG --> CURVES[Linear and Offset Progressive curves]
    MV -->|fees| AW[Atom wallets]
    WARDEN[AtomWarden] -->|assigns owners| AW
    MV -->|utilization| TB[TrustBonding]
    TB -->|pays rewards| SEC[SatelliteEmissionsController]
    TB -->|veto weight| DAO[Governance DAO]
    DAO --> TL[Timelocks]
    TL -->|upgrade and configure| MV
  end
  BEC -->|epoch rewards| HUB
  HUB -->|Metalayer bridge| SEC
```

## Contracts by task

| You want to | Use |
| --- | --- |
| Create atoms and triples, deposit and redeem | [MultiVault](/docs/contracts/multivault) |
| Understand how shares are priced | [Bonding curves](/docs/contracts/bonding-curves) |
| Collect the fees an atom earns, or use it as a smart account | [Atom wallets](/docs/contracts/atom-wallets) |
| Hold, wrap or bridge TRUST | [TRUST token](/docs/contracts/trust-token) |
| Lock TRUST for voting power and epoch rewards | [TrustBonding](/docs/contracts/trust-bonding) |
| Understand how new TRUST is issued | [Emissions](/docs/contracts/emissions) |
| **Earn a fee on the activity you route into Intuition** | [FeeProxy](/docs/contracts/fee-proxy) |
| See the bridge, swap router and automation contracts | [Periphery contracts](/docs/contracts/periphery) |
| Learn who can upgrade or change the protocol | [Governance](/docs/contracts/governance) |
| Check what has been audited | [Audits](/docs/contracts/audits) |
| Find an address | [Deployments](/docs/contracts/deployments) |
| Read live costs, fees and limits | [Configuration](/docs/contracts/configuration) |
| Decode a receipt or a revert | [Events and errors](/docs/contracts/events-and-errors) |

## Upgrades and control

Most contracts are upgradeable proxies. Two TimelockControllers on Intuition mainnet hold the power to change them. The **Upgrades timelock** administers every proxy and the atom wallet beacon. The **Parameters timelock** is the only caller of MultiVault's configuration setters and TrustBonding's bounds. Proposals reach the timelocks through the governance DAO, where veTRUST holders can veto them. The admin multisig can also schedule directly. A separate pauser multisig can pause MultiVault, TrustBonding and FeeProxy, and only the admin multisig can unpause them.

On Base, the Base admin multisig and the Base upgrades timelock control Trust and BaseEmissionsController. [Governance](/docs/contracts/governance) lists every role, delay and address.

## Source and artifacts

| Item | Detail |
| --- | --- |
| Core source | [`intuition-contracts-v2`](https://github.com/0xIntuition/intuition-contracts-v2/tree/82cfcdb832c100fd2e53ee3f474289ae14cc6020), built with Foundry. Licensed under the Business Source License 1.1, which converts to MIT no later than October 15, 2027. |
| Periphery source | [`intuition-contracts-v2-periphery`](https://github.com/0xIntuition/intuition-contracts-v2-periphery/tree/1d951b225d30f578667f4247e031df86a5ba7996) |
| Compiler | Solidity 0.8.29, optimizer at 10,000 runs, EVM version `cancun` |
| Core artifact | `@0xintuition/contracts-v2@1.1.0-alpha.1`, with ABIs for MultiVault v1.1.0, FeeProxy, WrappedTrust and the other core contracts |
| Periphery artifact | `@0xintuition/contracts-v2-periphery@1.1.0-alpha.0`, with the swap-and-bridge router |

The TypeScript packages wrap these ABIs. The protocol package encodes MultiVault and TrustBonding calls, the periphery package covers FeeProxy and the deployments package resolves addresses. Before you call a method, match the chain and address to an implementation that has it. [Contract artifact provenance](https://github.com/0xIntuition/packages/blob/ccae0f0d0277cddd8490b72c49d3771866e7ffea/docs/contract-artifacts.md)

<AppliesTo />
