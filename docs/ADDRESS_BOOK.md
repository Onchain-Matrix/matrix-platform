# Onchain Matrix Address Book

Live and planned deployments. Update after each deploy. See `docs/DEPLOY-CHECKS.md` for pre/post-deploy verification.

## Sepolia (11155111) — Ready for testing
- Market Proxy: `0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804`
- Vault Proxy: `0x9873a23F57f7bAdA8Db239e51Ae29d1Fe0c33515`
- Owner: `0x06174575CAa02D508Ce45b194bD868C3b434BeFA`
- Factory: Deploy via `contracts/script/DeployFactory.s.sol` or the **fixed** one-shot `DeploySepoliaTest.s.sol` (tracks deployedMarkets; supports `deployMarketFull` and now deploys a second e-mode market). Update frontend/config/addresses.ts factory field for dynamic discovery + symbols + multi-market overview cards in MarketsView. Factory exposes `getMarketSymbols`, `getAllMarketsFullInfo`, `getAggregateReserves`.
- FlashLoanReceiver: Deploy via `DeployFlashReceiver.s.sol` or one-shot script
- Timelock: Deploy via `DeployTimelock.s.sol` or one-shot (sets 1h delay for testing). Update addresses.ts timelock field for queue helper UI in MarketsView.

## BNB Testnet (97)
- Market: `0xb0D4240173f09B7A5c5F4Ad0329C158a0213827f`

## Mainnet placeholders (deploy with factory + verified tokens/oracles)
- Ethereum (1): USDC/WETH, USDC/NVDAon, USDC/TSLAon, USDC/PAXG, etc. — see frontend/config/markets.ts
- BNB Chain (56): USDC/NVDAB, etc.
- Base (8453): USDC/NVDAon (Base)

## Notes
- Use MatrixFactory for new isolated markets (tracks deployed list; `deployMarketFull` for one-shot RF/caps/ceiling/e-mode; `getMarketSymbols` for discovery; batch full info for risk cards). See docs/FACTORY-DEPLOY.md and docs/MULTI-MARKET-SEPOLIA.md.
- Debt ceiling provides isolation-mode style borrow limits per market (tested in MatrixMarketAuditIsolation.t.sol).
- After deploy, update frontend/config/addresses.ts and markets.ts.
- For upgrades: deploy new MatrixMarketUpgradeable implementation, then upgrade proxy from owner. See docs/SEPOLIA-UPGRADE.md.
- Timelock: deploy MatrixTimelock and transfer market ownership to it for delayed param changes. Helpers available for common functions. See docs/TIMELOCK-EXAMPLES.md. Frontend queue panel appears once address is set.
- Frontend Owner Controls, flash loan UI (premium + total repay + liquidity check), liquidation UI, color-coded risk indicators (HF green/yellow/red, util warning) + risk warning banner, Max buttons (constraint-aware), multi-market overview cards, and historical charts (with 95% util cap line + time labels + expanded recent sample data for range testing) available after Vercel redeploy.
- Dynamic multi-market list activates once factory address is non-zero and now shows nice token symbols via getSymbols + clickable overview cards. One-shot deploy now includes a second market for multi-market testing.

Last updated: 2026-12-30 (isolation audit tests + overview cards + expanded snapshots)
