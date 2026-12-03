---
title: "Emissions"
sidebar_label: "Emissions"
description: "Compute any epoch's TRUST emissions and follow new supply from the Base mint to a bonder's claim and back."
kind: reference
reader: ["app", "agent", "operator"]
packages: ["@0xintuition/protocol"]
---

New TRUST is minted on Base once per two-week epoch, bridged to Intuition and paid to bonders who claim rewards. Two controllers share the same schedule. `BaseEmissionsController` mints on Base. `SatelliteEmissionsController` holds the bridged rewards on Intuition and pays out claims made through TrustBonding.

## The schedule

| Parameter | Value |
| --- | --- |
| Start | Unix time 1,762,268,400, which is November 4, 2025 at 15:00 UTC |
| Epoch length | 1,209,600 seconds (14 days) |
| Emissions per epoch, epochs 0–25 | 75,000,000 ÷ 26 ≈ 2,884,615.38 TRUST |
| Reduction | 10% every 26 epochs (364 days) |
| Supply cap | None |

Emissions for epoch `N` are:

```text
E(N) = (75,000,000 / 26) × 0.9^⌊N / 26⌋   TRUST
```

The first reduction took effect at epoch 26, so epochs 26 to 51 each emit about 2,596,153.85 TRUST. Each controller exposes the same views: `getCurrentEpoch()`, `getEpochTimestampStart(epoch)`, `getEpochTimestampEnd(epoch)` and `getEmissionsAtEpoch(epoch)`. These values were read from both controllers on December 3, 2026, during epoch 28. [CoreEmissionsController](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/src/protocol/emissions/CoreEmissionsController.sol)

## From mint to claim

```mermaid
flowchart LR
  A[EmissionsAutomationAdapter<br/>Base] -->|mintAndBridgeCurrentEpoch| B[BaseEmissionsController<br/>Base]
  B -->|mint| T[Trust ERC-20]
  B -->|Metalayer bridge| S[SatelliteEmissionsController<br/>Intuition]
  U[Bonder] -->|claimRewards| TB[TrustBonding]
  TB -->|transfer| S
  S -->|native TRUST| U
```

1. **Mint and bridge.** An account with `CONTROLLER_ROLE` calls `mintAndBridgeCurrentEpoch()` on Base. The controller mints that epoch's emissions and bridges them to the satellite. Each epoch can be minted once. `mintAndBridge(epoch)` can mint an earlier epoch that was missed. `getEpochMintedAmount(epoch)` shows what was minted.
2. **Automate it.** The `EmissionsAutomationAdapter` holds `CONTROLLER_ROLE` on Base. A keeper calls its `performUpkeep` when `checkUpkeep` reports that the current epoch has not been minted.
3. **Claim.** A bonder calls `claimRewards` on TrustBonding during the next epoch. TrustBonding computes the reward and asks the satellite to `transfer` native TRUST to the recipient. See [TrustBonding](/docs/contracts/trust-bonding) for the reward formula.

[BaseEmissionsController](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/src/protocol/emissions/BaseEmissionsController.sol) · [SatelliteEmissionsController](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/src/protocol/emissions/SatelliteEmissionsController.sol) · [EmissionsAutomationAdapter](https://github.com/0xIntuition/intuition-contracts-v2-periphery/blob/1d951b225d30f578667f4247e031df86a5ba7996/contracts/EmissionsAutomationAdapter.sol)

## Unclaimed emissions

A reward that is not claimed during the epoch after it was earned is forfeited. Once an epoch is at least two epochs old, TrustBonding's `getUnclaimedRewardsForEpoch(epoch)` reports the epoch's full emissions minus what was claimed. That figure uses the scheduled emissions, not the amount reduced by utilization, so it also includes rewards withheld because utilization was low.

The satellite can handle that amount once per epoch, in one of two ways.

- `bridgeUnclaimedEmissions(epoch)`, called by `OPERATOR_ROLE`, bridges it back to Base.
- `withdrawUnclaimedEmissions(epoch, recipient)`, called by the satellite's admin, sends it to a recipient on Intuition.

`getReclaimedEmissions(epoch)` shows the amount handled. On Base, the controller's admin can `burn` TRUST the controller holds.

## Roles

| Contract | Role | Can |
| --- | --- | --- |
| BaseEmissionsController | `CONTROLLER_ROLE` | Mint and bridge an epoch |
| BaseEmissionsController | `DEFAULT_ADMIN_ROLE` | Set the token, satellite and bridge parameters, burn or withdraw held TRUST |
| SatelliteEmissionsController | `CONTROLLER_ROLE` | Transfer rewards. Held by TrustBonding. |
| SatelliteEmissionsController | `OPERATOR_ROLE` | Bridge an epoch's unclaimed emissions back to Base |
| SatelliteEmissionsController | `DEFAULT_ADMIN_ROLE` | Set TrustBonding and bridge parameters, withdraw unclaimed emissions |

The Base admin multisig holds `DEFAULT_ADMIN_ROLE` on BaseEmissionsController. The Intuition admin multisig holds it on SatelliteEmissionsController.

## Related

- [TRUST token](/docs/contracts/trust-token) describes the three forms of TRUST.
- [TrustBonding](/docs/contracts/trust-bonding) explains how much of each epoch a bonder can claim.
- [Audits](/docs/contracts/audits) lists the review that covered the emissions contracts.

<AppliesTo />
