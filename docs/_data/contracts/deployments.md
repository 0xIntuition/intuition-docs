---
title: "Deployments"
sidebar_label: "Deployments"
description: "Look up the pinned core, periphery, bridge asset and multicall addresses by chain ID."
kind: reference
reader: ["app", "agent"]
packages: ["@0xintuition/deployments"]
---

Use the chain ID and contract name together when selecting an address. For an asset-specific hub or spoke, also match the asset. The table contains the address maps exported by the pinned deployments package.

| Chain ID | Network | RPC | Explorer |
| --- | --- | --- | --- |
| 1155 | Intuition mainnet | `https://rpc.intuition.systems` | [explorer.intuition.systems](https://explorer.intuition.systems/) |
| 13579 | Intuition testnet | `https://testnet.rpc.intuition.systems` | [testnet.explorer.intuition.systems](https://testnet.explorer.intuition.systems/) |
| 8453 | Base mainnet, for Base-side contracts and bridge assets | `https://mainnet.base.org` | [basescan.org](https://basescan.org/) |
| 84532 | Base Sepolia, for associated testnet contracts | `https://sepolia.base.org` | [sepolia.basescan.org](https://sepolia.basescan.org/) |

Native TRUST is the gas token on both Intuition networks. See [Networks](/docs/reference/networks) for WebSocket endpoints and wallet settings.

## Contract addresses

{/* generated:start deployments */}

| Chain ID | Contract | Asset | Address |
| --- | --- | --- | --- |
| 1155 | AtomWalletBeacon | — | `0xC23cD55CF924b3FE4b97deAA0EAF222a5082A1FF` |
| 1155 | AtomWalletFactory | — | `0x33827373a7D1c7C78a01094071C2f6CE74253B9B` |
| 1155 | AtomWarden | — | `0x98C9BCecf318d0D1409Bf81Ea3551b629fAEC165` |
| 1155 | BondingCurveRegistry | — | `0xd0E488Fb32130232527eedEB72f8cE2BFC0F9930` |
| 1155 | EntryPoint | — | `0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108` |
| 1155 | FeeProxy | — | `0x45B65BB9FFC4BC51C9e3a56902d9183dcff51B55` |
| 1155 | LinearCurve | — | `0xc3eFD5471dc63d74639725f381f9686e3F264366` |
| 1155 | MetaERC20Spoke | USDC | `0x7e41962bE9B2640e653BfA8c8713A905659FE157` |
| 1155 | MetaERC20Spoke | WETH | `0xFB4BAa05BF339AD6074047176F90757A6C87f944` |
| 1155 | MetaNativeSpoke | — | `0x375135fe908dD62f3C7939FA4e65bf41Da721AB9` |
| 1155 | MultiVault | — | `0x6E35cF57A41fA15eA0EaE9C33e751b01A784Fe7e` |
| 1155 | OffsetProgressiveCurve | — | `0x23afF95153aa88D28B9B97Ba97629E05D5fD335d` |
| 1155 | SatelliteEmissionsController | — | `0x73B8819f9b157BE42172E3866fB0Ba0d5fA0A5c6` |
| 1155 | TrustBonding | — | `0x635bBD1367B66E7B16a21D6E5A63C812fFC00617` |
| 1155 | WrappedTrust | — | `0x81cFb09cb44f7184Ad934C09F82000701A4bF672` |
| 1155 | multicall3 | — | `0xcA11bde05977b3631167028862bE2a173976CA11` |
| 8453 | Base bridge asset | USDC | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` |
| 8453 | Base bridge asset | WETH | `0x4200000000000000000000000000000000000006` |
| 8453 | BaseEmissionsController | — | `0x7745bDEe668501E5eeF7e9605C746f9cDfb60667` |
| 8453 | MetaERC20Hub | USDC | `0x7e41962bE9B2640e653BfA8c8713A905659FE157` |
| 8453 | MetaERC20Hub | WETH | `0xFB4BAa05BF339AD6074047176F90757A6C87f944` |
| 8453 | Trust | — | `0x6cd905dF2Ed214b22e0d48FF17CD4200C1C6d8A3` |
| 13579 | AtomWalletBeacon | — | `0x4B0aC884843576dBA0B0fda925f202aB8b546E33` |
| 13579 | AtomWalletFactory | — | `0xa4e96c6dB8Dd3314c64bF9d0E845A4905a8705d4` |
| 13579 | AtomWarden | — | `0x040B7760EFDEd7e933CFf419224b57DFB9Eb4488` |
| 13579 | BondingCurveRegistry | — | `0x2AFC4949Dd3664219AA2c20133771658E93892A1` |
| 13579 | DynamicFeeFlatPriceCurve | — | `0x9428214CA6545e653CE420e96De9F09b62feFaFe` |
| 13579 | EntryPoint | — | `0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108` |
| 13579 | FeeProxy | — | `0xD9BAA732a542F7C964cCa1bF9a246d4a5F1A0d79` |
| 13579 | LinearCurve | — | `0x6df5eecd9B14E31C98A027b8634876E4805F71B0` |
| 13579 | MultiVault | — | `0x2Ece8D4dEdcB9918A398528f3fa4688b1d2CAB91` |
| 13579 | OffsetProgressiveCurve | — | `0xE65EcaAF5964aC0d94459A66A59A8B9eBCE42CbB` |
| 13579 | SatelliteEmissionsController | — | `0x21c20007879b560CCd3470C8F6E137B9fDf120F4` |
| 13579 | TrustBonding | — | `0xFd318c71928a59D49F1FC6D08B925a656688aD4E` |
| 13579 | WrappedTrust | — | `0xDE80b6EE63f7D809427CA350e30093F436A0fe35` |
| 13579 | multicall3 | — | `0xcA11bde05977b3631167028862bE2a173976CA11` |
| 84532 | BaseEmissionsController | — | `0x82592aF86cb8E7BF1167464c6aAE93B2f4447dC4` |
| 84532 | Trust | — | `0xA54b4E6e356b963Ee00d1C947f478d9194a1a210` |

{/* generated:end */}

## Governance and administration addresses

The mainnet and Base addresses are recorded in the [mainnet governance update](https://github.com/0xIntuition/intuition-docs/blob/f18d3110f42b52511c2082fa86fdb1700d012cca/docs/_data/intuition-smart-contracts/deployments.md), separately from the generated package maps above. The testnet and Base Sepolia addresses belong to the public testnet deployment, whose Intuition testnet contracts were upgraded in place to v1.1.0 on December 15, 2026. They are reference entries, not addresses exported by the pinned deployments package. See [Governance](/docs/contracts/governance) for timelock delays, vetoes, and direct multisig powers.

| Chain ID | Contract or role | Address |
| --- | --- | --- |
| 1155 | DAO (governance) | `0x9c965C3D39beb6293ca92cd35e552963e913F4Fd` |
| 1155 | OptimisticTokenVotingPlugin | `0x013d36E344ce912440Bc615f774fAD73F7d62c3D` |
| 1155 | VeTrustVotesAdapter | `0x83d2c9D0fc344598166533dd306034ae8E75bD0f` |
| 1155 | Upgrades TimelockController | `0x321e5d4b20158648dFd1f360A79CAFc97190bAd1` |
| 1155 | Parameters TimelockController | `0x71b0F1ABebC2DaA0b7B5C3f9b72FAa1cd9F35FEA` |
| 1155 | Admin multisig (4 of 8) | `0xbeA18ab4c83a12be25f8AA8A10D8747A07Cdc6eb` |
| 1155 | Pauser multisig (3 of 8) | `0x38F6bb834D1e6fd92D3E9C849d4E62faAfd6E577` |
| 8453 | Upgrades TimelockController | `0x1E442BbB08c98100b18fa830a88E8A57b5dF9157` |
| 8453 | Admin multisig (4 of 8) | `0xCa66d181c76eAE6439B90Fb5f73bF6252107AE4E` |
| 13579 | DAO (governance) | `0xaED37E88f3F4A95942180F13c0Ea4f02cd8A4AEf` |
| 13579 | OptimisticTokenVotingPlugin | `0x234f9b9B4b8e765d2a8A98C819c52b7804ABebbA` |
| 13579 | VeTrustVotesAdapter | `0x99D7d9568f68ABa01d43d19052CaAde08B27A0ba` |
| 13579 | Upgrades TimelockController | `0x2c3Af9B924674096B61B72f2237B4Dc4239b7e50` |
| 13579 | Parameters TimelockController | `0x8E1d09A611AfCcBF1EEd92Be66F518D4AEaDa649` |
| 84532 | Upgrades TimelockController | `0x0987E76F5A7C148a686b519f3D626f60A55c8E74` |

The Base admin multisig holds roles on Trust and BaseEmissionsController and operates the Base upgrades timelock. The Intuition governance DAOs do not govern Base contracts. The testnet DAO votes with veTRUST from the testnet TrustBonding. On Intuition mainnet, the pauser multisig can pause MultiVault, TrustBonding, and FeeProxy; unpausing requires the admin multisig.

## Base periphery

These Base contracts come from the [periphery repository's deployment list](https://github.com/0xIntuition/intuition-contracts-v2-periphery/blob/1d951b225d30f578667f4247e031df86a5ba7996/README.md#deployed-contracts). The TRUST hub is not in the generated table above. See [Periphery contracts](/docs/contracts/periphery) for what each one does.

| Chain ID | Contract | Asset | Address |
| --- | --- | --- | --- |
| 8453 | MetaERC20Hub | TRUST | `0xE12aaF1529Ae21899029a9b51cca2F2Bc2cfC421` |
| 8453 | EmissionsAutomationAdapter | — | `0xb1ce9Ac324B5C3928736Ec33b5Fd741cb04a2F2d` |
| 1155, 8453 | Safe singleton factory | — | `0x914d7Fec6aaC8cd542e72Bca78B30650d45643d7` |

`MetaNativeSpoke` on chain 1155 is the TRUST spoke. It releases bridged TRUST as native gas.

The `TrustSwapAndBridgeRouter` map is empty in this release. The previous Base router lacks features and fixes in the current version, so its address is not listed. The new router's address will be added once it is redeployed. `DynamicFeeFlatPriceCurve` has an address only on Intuition testnet in this pin. Empty entries supply no target for an application.

## Match the implementation

The pinned contract repository lists a different mainnet WrappedTrust address in its deployment notes. The table above follows the V2 package used by its lookup helpers. The live TrustBonding contract confirms it: its `token()` returns `0x81cFb09cb44f7184Ad934C09F82000701A4bF672`. Check the intended deployment before carrying an address over from an older integration. [Contract repository deployment notes](https://github.com/0xIntuition/intuition-contracts-v2/blob/82cfcdb832c100fd2e53ee3f474289ae14cc6020/deployments.md)

Core lookup helpers accept `AddressOverrides` keyed by contract name and chain ID for historical or custom deployments. An override selects the requested address. For a historical read, also select the block and ABI appropriate to that deployment. The core v1.1.0 ABI describes the published artifact. The deployments package cautions that new functions require the corresponding mainnet upgrade. Confirm implementation compatibility for the network and block before relying on a new method.

[Core addresses](https://github.com/0xIntuition/packages/blob/ccae0f0d0277cddd8490b72c49d3771866e7ffea/packages/deployments/src/deployments.ts) · [Periphery and bridge addresses](https://github.com/0xIntuition/packages/blob/ccae0f0d0277cddd8490b72c49d3771866e7ffea/packages/deployments/src/periphery-deployments.ts) · [Address overrides](https://github.com/0xIntuition/packages/blob/ccae0f0d0277cddd8490b72c49d3771866e7ffea/packages/deployments/src/address-overrides.ts) · [Compatibility notes](https://github.com/0xIntuition/packages/blob/ccae0f0d0277cddd8490b72c49d3771866e7ffea/packages/deployments/README.md)

<AppliesTo />
