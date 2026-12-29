# Mainnet Readiness Checklist

Updated for post-core-implementation state + recent Sepolia polish.

## Contracts
- [x] MatrixMarketUpgradeable (full index-based logic, e-mode, RF, caps, debt ceiling, flash 9bps, UUPS)
- [x] MatrixFactory (multi-market, deployWithParams / WithEMode / Full, tracking + getMarketDetails)
- [x] MatrixTimelock (queue / execute / cancel + helpers including ownership transfer)
- [x] FlashLoanReceiver (test + production-ready callback)
- [x] DualOracle / ChainlinkOracle stubs
- [ ] Formal audit of MatrixMarketUpgradeable (recommended before large TVL)
- [ ] Multi-sig ownership transfer for mainnet markets (via Timelock)

## Deployment
- [ ] Deploy implementation + proxy per chain (see contracts/script/DeployUpgradeable.s.sol)
- [ ] Deploy Factory and update ADDRESS_BOOK.md + frontend/config/addresses.ts
- [ ] Deploy Timelock and transfer market ownership (see docs/TIMELOCK-FRONTEND.md)
- [ ] Configure real oracles (Chainlink) and IRM parameters per asset
- [ ] Set reserve factors, caps, debt ceilings appropriate for RWA (use deployMarketFull)
- [ ] Verify on block explorers

## Frontend / Backend
- [x] Dynamic market discovery via factory (MarketsView reads getDeployedMarkets)
- [x] Owner controls, flash UI (with premium preview + validation), liquidation UI, rate curve, Max buttons, simulate preview
- [x] Historical charts (auto-fetch /snapshots.json; label live vs demo; range selector; time labels)
- [ ] Host live snapshots.json or indexer endpoint (backend/indexer.ts ready)
- [ ] Address book population for each mainnet (docs/ADDRESS_BOOK.md)
- [ ] Timelock queue helper UI (docs stub ready)

## Testing
- [x] Core + audit + fuzz + invariant tests (including MatrixMarketAuditFlash.t.sol)
- [ ] Full Sepolia e2e (use DeploySepoliaTest.s.sol or upgrade existing proxy)
- [ ] Liquidation / flash / e-mode / timelock flows verified on testnet

## Risk Parameters (starting suggestions)
- LLTV: 75-86% base; e-mode 90% for highly correlated pairs
- Reserve factor: 10%
- Liquidation incentive: 5%
- Utilization cap: 95%
- Close factor: 50% (HF ≥ 0.95) / 100% (HF < 0.95)
- Flash premium: 9 bps to reserves

See also docs/AUDIT-NOTES.md and docs/SEPOLIA-E2E.md.
