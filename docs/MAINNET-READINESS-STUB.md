# Mainnet Deployment Readiness Stub

This document captures the remaining steps and structured placeholders for moving from Sepolia multi-market testing to mainnet RWA markets. Use after the Dec 29 testing window confirms E2E flows.

## Pre-Mainnet Checklist

- [ ] Professional audit of MatrixMarketUpgradeable, MatrixFactory, MatrixTimelock (coverage notes in AUDIT-NOTES.md)
- [ ] Verify IRM parameters against desired risk profile (current default is conservative)
- [ ] Confirm Chainlink / DualOracle integrations for target RWA assets (NVDAon, TSLAon, PAXG, etc.)
- [ ] Set production Timelock delay (recommend ≥ 2 days; current MIN_DELAY=1h is testing-only)
- [ ] Transfer market ownership to Timelock or DAO after parameter freeze
- [ ] Populate frontend/config/addresses.ts and markets.ts with verified mainnet addresses
- [ ] Run DeployFactory + deployMarketFull for each isolated RWA pair
- [ ] Post-deploy checks: symbols, e-mode status, RF, caps, paused=false, factory tracking (see DEPLOY-CHECKS.md)

## Placeholder Address Book (Mainnet)

| Chain | Loan | Collateral | Market | Factory | Timelock | Notes |
|-------|------|------------|--------|---------|----------|-------|
| Ethereum (1) | USDC | NVDAon | TBD | TBD | TBD | Use deployMarketFull + e-mode if correlated |
| Ethereum (1) | USDC | TSLAon | TBD | TBD | TBD | |
| Ethereum (1) | USDC | PAXG | TBD | TBD | TBD | |
| BNB (56) | USDC | NVDAB | TBD | TBD | TBD | |
| Base (8453) | USDC | NVDAon | TBD | TBD | TBD | |

Update this table and docs/ADDRESS_BOOK.md after each successful deploy.

## Recommended Deploy Sequence

1. Deploy MatrixMarketUpgradeable implementation
2. Deploy MatrixFactory(impl, owner)
3. Deploy MatrixTimelock(owner) and setDelay to production value
4. For each market: factory.deployMarketFull(...) then optionally transferOwnership to Timelock
5. Update frontend address book and redeploy Vercel
6. Run keeper / indexer if live historical charts are desired

## Sepolia Testing Status (as of 2026-12-30)

- One-shot DeploySepoliaTest.s.sol deploys multi-market stack including e-mode market
- Dynamic factory discovery + symbols + Timelock queue panel ready in MarketsView
- Full risk dashboard (color-coded HF, warning banner, distance-to-liq, close factor, live rates, charts) available
- Use docs/SEPOLIA-E2E-CHECKLIST.md for the testing window

Last updated: 2026-12-30
