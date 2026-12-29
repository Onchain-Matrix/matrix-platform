# Mainnet Deployment Readiness Checklist

For moving beyond Sepolia testing toward production Aave V3 / Morpho-like markets.

## Pre-deploy
- [ ] Audit completed (or at least extensive fuzz + invariant coverage — see MatrixMarketFuzz.t.sol + MatrixMarketFuzzExtra.t.sol + existing audit tests)
- [ ] Timelock deployed (via DeployTimelock.s.sol) and market ownership transferred (use MatrixTimelock helpers)
- [ ] Oracles verified (Chainlink or DualOracle) for each pair
- [ ] Interest rate model parameters reviewed for the asset pair
- [ ] Reserve factor, caps, debt ceiling, e-mode LLTV decided per market
- [ ] Factory deployed and ownership secured

## Deploy steps (per chain)
1. Deploy MatrixMarketUpgradeable implementation.
2. Deploy MatrixFactory pointing at the implementation.
3. Use factory `deployMarketWithParams` or `deployMarketWithEMode` for each collateral.
4. Deploy MatrixTimelock via `contracts/script/DeployTimelock.s.sol`.
5. Transfer market ownership to timelock.
6. Verify all contracts on the block explorer.
7. Update `docs/ADDRESS_BOOK.md` and `frontend/config/addresses.ts` + `markets.ts`.
8. Optional: queue initial parameters via timelock helpers.

## Post-deploy
- [ ] Seed initial liquidity (or open to public supply)
- [ ] Confirm getMarketSnapshot, rates, health views work
- [ ] Frontend points to correct factory for dynamic discovery
- [ ] Indexer running and writing snapshots.json (or host a static file)
- [ ] Risk dashboard shows accurate HF, distance-to-liquidation, close factor, util headroom
- [ ] Pause / incentive / reserves controls restricted to owner or timelock

## Current placeholders
See docs/ADDRESS_BOOK.md. Ethereum, BNB, Base markets still need real deploys.

## Sepolia testing bridge
The live Sepolia market can be upgraded (see SEPOLIA-UPGRADE.md) and a factory + timelock deployed so the full multi-market + flash + e-mode + owner controls + governance flow is testable before mainnet.
