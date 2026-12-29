# Onchain Matrix Address Book

Live and planned deployments. Update after each deploy.

## Sepolia (11155111) — Ready for testing
- Market Proxy: `0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804`
- Vault Proxy: `0x9873a23F57f7bAdA8Db239e51Ae29d1Fe0c33515`
- Owner: `0x06174575CAa02D508Ce45b194bD868C3b434BeFA`
- Factory: Deploy via `contracts/script/DeployFactory.s.sol` (tracks deployedMarkets). Update frontend/config/addresses.ts factory field for dynamic discovery in MarketsView.

## BNB Testnet (97)
- Market: `0xb0D4240173f09B7A5c5F4Ad0329C158a0213827f`

## Mainnet placeholders (deploy with factory + verified tokens/oracles)
- Ethereum (1): USDC/WETH, USDC/NVDAon, USDC/TSLAon, USDC/PAXG, etc. — see frontend/config/markets.ts
- BNB Chain (56): USDC/NVDAB, etc.
- Base (8453): USDC/NVDAon (Base)

## Notes
- Use MatrixFactory for new isolated markets (now tracks deployed list; see docs/FACTORY-DEPLOY.md).
- After deploy, update frontend/config/addresses.ts and markets.ts.
- For upgrades: deploy new MatrixMarketUpgradeable implementation, then upgrade proxy from owner. See docs/SEPOLIA-UPGRADE.md.
- Timelock: deploy MatrixTimelock and transfer market ownership to it for delayed param changes. Helpers available for common functions. See docs/TIMELOCK-EXAMPLES.md.
- Frontend Owner Controls, flash loan UI, and util headroom available after Vercel redeploy for e-mode / RF / pause / incentive / caps / debt ceiling / reserves withdrawal on Sepolia.
- Dynamic multi-market list activates once factory address is non-zero.
