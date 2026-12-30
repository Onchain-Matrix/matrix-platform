# Onchain Matrix Platform — Roadmap to Aave V3 / Morpho Parity

Last updated: 2026-12-30

## Completed this cycle

- **Full MatrixMarketUpgradeable implementation**: Share-based index accounting, interest accrual, reserve factor routing, e-mode LLTV, supply/borrow caps, debt ceiling, flash loans (9 bps premium to reserves), health-factor liquidations with close factor, pause, and comprehensive views (`getAvailableToBorrow` respecting all constraints, `getRiskIndicators`, `getMarketDetails`, symbols, etc.).
- **UUPS upgradeable + Ownable + Reentrancy + Pausable**.
- **New parity test suite** (`MatrixMarketParityFull.t.sol`): e-mode power increase, RF interest routing, multi-constraint available borrow, flash premium, close factor.
- **Factory multi-market support** already strong (deployMarketFull, batch views, aggregate reserves/liquidity, pauseAll).
- **Sepolia e2e readiness**: DeploySepoliaTest.s.sol, flash receiver, timelock stubs, address book updates documented.
- **Frontend historical charts**: Auto-load from `/snapshots.json` with range filters, demo fallback, live/demo status. Expanded sample data for better testing.
- **Governance stubs**: MatrixTimelock with queue helpers.
- **Audit-oriented tests**: Extensive existing suite + new coverage.
- **Fuzz solvency invariants** (`MatrixMarketFuzzSolvency.t.sol`): Share/asset consistency, no insolvency under random actions + accrual, indexes never decrease.
- **Post-deploy verification script** (`VerifyDeployment.s.sol`): Confirms ownership, LLTV, RF, caps, indexes, factory markets for mainnet/Sepolia readiness.
- **Risk dashboard polish** (`MarketsView.tsx`): Aggregate reserves + liquidity from factory, e-mode indicators, high-util warnings, richer per-market cards.
- **Address book readiness notes**: Clearer mainnet placeholders, RWA guidance, post-deploy update instructions.

## Highest-priority remaining

1. **Mainnet deployment readiness**
   - Finalize address book for Ethereum / Base / BNB with real tokens + Chainlink feeds (partially done; update after actual deploy).
   - Deployment verification scripts and post-deploy checks (VerifyDeployment.s.sol added).
   - Timelock ownership transfer flow documented and tested.

2. **Risk dashboard polish**
   - Aggregate multi-market risk indicators in frontend (done in MarketsView).
   - Utilization heatmaps, distance-to-liq visuals, reserve tracking (further polish possible).

3. **Advanced e-mode / correlated assets**
   - Category-based e-mode (Aave style) instead of single toggle.
   - Isolation mode for new collateral (debt ceiling already used as isolation; further category support).

4. **More fuzzing & invariants**
   - Full Foundry invariant suite for indexes, solvency, share consistency under random actions (partial; FuzzSolvency added).
   - Liquidation incentive and close factor edge cases under price manipulation.

5. **Historical charts live wiring**
   - Indexer → snapshots.json pipeline for real event data (indexer ready; sample expanded).
   - Continuous compounding display and APY history.

6. **Governance completion**
   - Full timelock integration for parameter changes (RF, caps, e-mode, ownership).
   - Multi-sig ownership transition.

7. **P2P / Morpho-like features** (longer term)
   - Matching engine or peer-to-peer rates.
   - Vaults with performance fees.

## Sepolia testing window notes (Dec 29+)

- Deploy via `DeploySepoliaTest.s.sol` (includes factory + e-mode second market + flash + timelock).
- Update `frontend/config/addresses.ts` and `markets.ts` with logged addresses.
- Run `VerifyDeployment.s.sol` to confirm params.
- Test full flows: supply → collateral → borrow (with available constraints) → e-mode → liquidate → flash loan.
- Max button and position card use real `getAvailableToBorrow`.
- MarketsView now shows aggregate risk; HistoricalChart uses expanded `/snapshots.json`.

All changes pushed to `main`. Educational scaffold — not audited.
