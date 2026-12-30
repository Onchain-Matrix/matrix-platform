# Onchain Matrix Platform — Roadmap to Aave V3 / Morpho Parity

Last updated: 2026-12-31

## Completed this cycle

- **Full MatrixMarketUpgradeable implementation**: Share-based index accounting, interest accrual, reserve factor routing, e-mode LLTV, supply/borrow caps, debt ceiling, flash loans (9 bps premium to reserves), health-factor liquidations with close factor, pause, and comprehensive views (`getAvailableToBorrow` respecting all constraints, `getRiskIndicators`, `getMarketDetails`, symbols, etc.).
- **UUPS upgradeable + Ownable + Reentrancy + Pausable**.
- **New parity test suite** (`MatrixMarketParityFull.t.sol`): e-mode power increase, RF interest routing, multi-constraint available borrow, flash premium, close factor.
- **Factory multi-market support** already strong (deployMarketFull, batch views, aggregate reserves/liquidity, pauseAll).
- **Sepolia e2e readiness**: DeploySepoliaTest.s.sol, flash receiver, timelock stubs, address book updates documented.
- **Frontend historical charts**: Auto-load from `/snapshots.json` with range filters, demo fallback, live/demo status. Expanded sample data for better testing. Additional continuous compounding points added for longer APY history demo.
- **Governance stubs**: MatrixTimelock with queue helpers.
- **Audit-oriented tests**: Extensive existing suite + new coverage. New `MatrixMarketFuzzFlashIsolation.t.sol` (flash + isolation edges, reserves under isolation) and `MatrixMarketFactoryRiskInvariants.t.sol` (aggregate consistency, isolation count accuracy). Progress summarized in `docs/AUDIT_FUZZ_PROGRESS.md`.
- **Fuzz solvency invariants** (`MatrixMarketFuzzSolvency.t.sol`): Share/asset consistency, no insolvency under random actions + accrual, indexes never decrease.
- **Post-deploy verification script** (`VerifyDeployment.s.sol`): Confirms ownership, LLTV, RF, caps, indexes, factory markets for mainnet/Sepolia readiness. Enhanced with e-mode category notes and isolation count.
- **Risk dashboard polish** (`MarketsView.tsx`): Aggregate reserves + liquidity from factory, e-mode indicators, high-util warnings, richer per-market cards. Added utilization progress bars, color-coded risk visuals, isolation borders, and category notes. Isolation aggregate indicator added. Now includes isolation count and available under ceiling. Strengthened risk notes for isolation/RWA and soft util cap.
- **Address book readiness notes**: Clearer mainnet placeholders, RWA guidance (isolation via factory setter), post-deploy update instructions. Enhanced for multi-market overview. Linked to MAINNET_READINESS.md.
- **Fuzz liquidation edges** (`MatrixMarketFuzzLiquidation.t.sol`): Close factor enforcement, incentive seize calculation, price drop insolvency checks.
- **Governance transfer readiness**: `TransferOwnershipToTimelock.s.sol` script + `docs/GOVERNANCE.md` documenting full ownership transfer flow, multi-sig notes, and Sepolia testing steps. Updated with category queue notes.
- **Historical charts expansion**: Additional snapshots in `/snapshots.json` for longer continuous compounding / APY history demo. Polished status for Sepolia testing.
- **Category-based e-mode (Aave-style)**: Added EModeCategory struct, setEModeCategory (owner), setUserEMode (user-opt-in with health check), getUserEffectiveLLTV. Higher LLTV for correlated assets without global toggle. New test suite `MatrixMarketEModeCategories.t.sol`.
- **Isolation mode**: Explicit `isolationMode` flag + `setIsolationMode` on MatrixMarketUpgradeable. Debt ceiling acts as isolation limit when enabled. Timelock queue helper added. Frontend dashboard shows isolation status. Factory helper `setMarketIsolationMode` added for multi-market ops.
- **Fuzz isolation + category e-mode**: New `MatrixMarketFuzzIsolationEMode.t.sol` covering ceiling enforcement under isolation, category LLTV health transitions, and healthy position preservation. Additional `MatrixMarketFuzzIsolationEModeMore.t.sol` for category switch, accrual under isolation, inactive category revert, and collateral withdrawal edges.
- **Governance helpers**: `queueSetIsolationMode` and `queueSetEModeCategory` in MatrixTimelock for parameter changes via delay.
- **Risk dashboard polish**: MarketsView shows isolation vs open, better status notes for high util and isolation. Factory now provides `getAllMarketsRiskOverview` and `getIsolationMarketCount` for heatmap-ready data. Isolation count displayed in dashboard header.
- **Verification**: VerifyDeployment.s.sol now logs isolationMode, available under ceiling, isolation market count, and category readiness notes.
- **Charts wiring note**: HistoricalChart status clarifies indexer pipeline for live `/snapshots.json`. Indexer extended with IsolationModeSet, EModeCategorySet, UserEModeSet events for full history tracking. Status updated for Sepolia readiness.
- **Factory risk overview**: Batch view for isolation flags, available under ceiling, and util across all markets. Isolation setter for operational readiness.
- **Timelock governance tests**: New `MatrixMarketTimelockGovernance.t.sol` covering queue/execute isolation mode, e-mode categories, cancel, and early-execute revert.
- **Mainnet readiness docs**: New `docs/MAINNET_READINESS.md` with full pre-deploy checklist, steps, verification, and risk notes.
- **Audit fuzz progress docs**: `docs/AUDIT_FUZZ_PROGRESS.md` summarizing invariants and remaining targets.

## Highest-priority remaining

1. **Mainnet deployment readiness**
   - Finalize address book for Ethereum / Base / BNB with real tokens + Chainlink feeds (partially done; update after actual deploy).
   - Deployment verification scripts and post-deploy checks (VerifyDeployment.s.sol + TransferOwnership added; categories + isolation noted).
   - Timelock ownership transfer flow documented and tested (docs + script + unit tests added; execute on Sepolia).

2. **Risk dashboard polish**
   - Aggregate multi-market risk indicators in frontend (done in MarketsView; factory overview views ready; isolation count added).
   - Utilization heatmaps, distance-to-liq visuals, reserve tracking (bars + borders added; further heatmap possible with new overview).

3. **Advanced e-mode / correlated assets**
   - Category-based e-mode (Aave style) instead of single toggle. (Implemented: categories + user opt-in).
   - Isolation mode for new collateral (explicit isolationMode + debt ceiling; frontend indicator + factory setter added).

4. **More fuzzing & invariants**
   - Full Foundry invariant suite for indexes, solvency, share consistency under random actions (partial; FuzzSolvency + FuzzLiquidation + IsolationMore + FlashIsolation + FactoryRisk added).
   - Liquidation incentive and close factor edge cases under price manipulation (FuzzLiquidation covers basics).
   - Category e-mode fuzz for health transitions and inactive categories.
   - Multi-action time-warp + oracle manipulation invariants.

5. **Historical charts live wiring**
   - Indexer → snapshots.json pipeline for real event data (indexer ready with extended events; sample expanded; status polished).
   - Continuous compounding display and APY history.

6. **Governance completion**
   - Full timelock integration for parameter changes (RF, caps, e-mode, ownership, categories, isolation). (Script + docs + queue helpers + unit tests added).
   - Multi-sig ownership transition.

7. **P2P / Morpho-like features** (longer term)
   - Matching engine or peer-to-peer rates.
   - Vaults with performance fees.

## Sepolia testing window notes (Dec 29+)

- Deploy via `DeploySepoliaTest.s.sol` (includes factory + e-mode second market + flash + timelock).
- Update `frontend/config/addresses.ts` and `markets.ts` with logged addresses.
- Run `VerifyDeployment.s.sol` to confirm params, isolation count, and available under ceiling.
- Run `TransferOwnershipToTimelock.s.sol` after verification for governance flow test.
- Test full flows: supply → collateral → borrow (with available constraints) → e-mode (global or category) → liquidate → flash loan.
- Max button and position card use real `getAvailableToBorrow`.
- MarketsView now shows aggregate risk + utilization bars + isolation indicators + category notes + isolation count; HistoricalChart uses expanded `/snapshots.json`.
- New: setEModeCategory + setUserEMode for correlated efficiency testing. Factory.setMarketIsolationMode for isolation ops.
- Indexer now captures isolation and e-mode category events for history.
- Timelock unit tests cover isolation and category execution for governance readiness.
- New fuzz and factory invariant tests ready for local `forge test` before Sepolia.

All changes pushed to `main`. Educational scaffold — not audited.
