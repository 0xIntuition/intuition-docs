---
title: "TRUST token"
sidebar_label: "TRUST token"
description: "Tell the three forms of TRUST apart: the ERC-20 on Base, native gas on Intuition, and WTRUST for bonding."
kind: reference
reader: ["app", "agent", "operator"]
packages: ["@0xintuition/deployments"]
---

TRUST exists in three forms. They represent the same asset at different points in its journey.

| Form | Chain | Address | Used for |
| --- | --- | --- | --- |
| **TRUST** (ERC-20) | Base, chain 8453 | `0x6cd905dF2Ed214b22e0d48FF17CD4200C1C6d8A3` | Holding, trading and bridging. New supply is minted here. |
| **Native TRUST** | Intuition mainnet, chain 1155 | — | Gas, and every MultiVault deposit, creation and fee. |
| **WTRUST** (ERC-20) | Intuition mainnet, chain 1155 | `0x81cFb09cb44f7184Ad934C09F82000701A4bF672` | Locking in TrustBonding, and anywhere an allowance is needed. |

## TRUST on Base

`Trust` is an upgradeable ERC-20 with 18 decimals. `name()` returns `Intuition` and `symbol()` returns `TRUST`.

- **Minting.** Only the BaseEmissionsController can mint. It mints once per epoch on the [emissions schedule](/docs/contracts/emissions).
- **Burning.** Any holder can call `burn(amount)` to destroy their own tokens.
- **No hard cap.** The legacy contract defined a `MAX_SUPPLY` of one billion tokens, but the current `mint` does not enforce it. Supply grows with each epoch's emissions. Read `totalSupply()` for the current figure.
- **Administration.** The Base admin multisig holds `DEFAULT_ADMIN_ROLE` and can change the emissions controller. The proxy upgrades through the Base upgrades timelock. The Intuition governance DAO does not govern Base contracts.

[Trust](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/src/Trust.sol) · [Legacy TrustToken](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/src/legacy/TrustToken.sol)

## Native TRUST on Intuition

TRUST is the gas token of Intuition mainnet. MultiVault accepts it as `msg.value`, and every amount in a vault, a creation cost or a fee is denominated in native TRUST wei. Epoch rewards and atom wallet fees are paid in native TRUST too.

## WTRUST

WrappedTrust is a WETH9-style wrapper with no owner or admin. `deposit()` wraps the native TRUST you send, one for one. `withdraw(amount)` unwraps it. The token's name is `Wrapped TRUST` and its symbol `WTRUST`. TrustBonding locks WTRUST, so wrap native TRUST before calling `create_lock`.

The live TrustBonding contract reports WTRUST at `0x81cF…F672` as its token. The contract repository's deployment notes list a different address, which has no ERC-20 code on Intuition mainnet. Use the address above. [WrappedTrust](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/src/WrappedTrust.sol)

## Move TRUST between Base and Intuition

Metalayer hub and spoke contracts bridge TRUST between the two chains. TRUST locked in the hub on Base arrives on Intuition as native TRUST through the spoke.

| Contract | Chain | Address |
| --- | --- | --- |
| MetaERC20Hub (TRUST) | Base | `0xE12aaF1529Ae21899029a9b51cca2F2Bc2cfC421` |
| MetaNativeSpoke (TRUST) | Intuition mainnet | `0x375135fe908dD62f3C7939FA4e65bf41Da721AB9` |

The same bridge carries USDC and WETH through separate hubs and spokes, listed in [Deployments](/docs/contracts/deployments). Intuition's Metalayer domain ID is 1155. [Periphery deployments](https://github.com/0xIntuition/intuition-contracts-v2-periphery/blob/1d951b225d30f578667f4247e031df86a5ba7996/README.md#deployed-contracts)

`TrustSwapAndBridgeRouter` swaps ETH or an ERC-20 for TRUST on Base and bridges it to Intuition in one transaction. Its redeployment is pending. See [Periphery](/docs/contracts/periphery).

## Related

- [Emissions](/docs/contracts/emissions) explains how new TRUST is minted and distributed.
- [TrustBonding](/docs/contracts/trust-bonding) locks WTRUST for voting power and rewards.
- [Networks](/docs/reference/networks) lists RPC endpoints and chain IDs.

<AppliesTo />
