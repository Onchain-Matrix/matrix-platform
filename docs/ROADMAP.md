# Onchain Matrix Roadmap — Path to Aave V3 / Morpho Parity

## Completed

[... previous items ...]

- [x] **Fixed one-shot Sepolia deploy** (DeploySepoliaTest.s.sol now uses correct MatrixFactory(impl, owner) constructor + deploys second market via deployMarketFull with e-mode; Timelock delay set to 1h for testing)
- [x] **New audit tests for factory full deploy** (MatrixMarketFactoryFull.t.sol: param setting, e-mode on/off, ownership)
- [x] **Historical chart time labels** (first/last timestamps for better live/demo distinction)
- [x] **Risk dashboard further polish** (color-coded Health Factor: green >1.5, yellow >1.05, red ≤1.05; util warning color)
- [x] **Full MarketsView restoration + polish** (complete risk dashboard with multi-market selector, color-coded HF/util, owner controls, flash loan UI, liquidation UI, rate curve samples, Max buttons, simulate HF preview, historical charts integration) — restored after corruption
- [x] **Sample snapshots.json for charts** (frontend/public/snapshots.json with realistic util/APY data for immediate testing)
- [x] **HistoricalChart range selector** (24h / 7d / All buttons for better testing of live vs demo data)
- [x] **Timelock integration tests** (MatrixTimelockIntegration.t.sol: queue/execute RF and e-mode, delay enforcement, cancel)
- [x] **Additional fuzz tests for governance params** (MatrixMarketFuzzGovernance.t.sol: RF bounds, e-mode higher-than-base, incentive bounds, debt ceiling enforcement)
- [x] **Dynamic factory market discovery (frontend)** (MarketsView now reads getDeployedMarkets when factory address is non-zero and appends to selector; ready for multi-market Sepolia testing after address update)
- [x] **Flash loan UI polish** (premium preview calculated live, basic address validation, clearer labels)
- [x] **Flash audit tests** (MatrixMarketAuditFlash.t.sol: exact premium, insufficient liquidity, zero amount, callback failure, paused)
- [x] **Timelock frontend helper docs** (docs/TIMELOCK-FRONTEND.md for ownership transfer + queue flow)
- [x] **Expanded sample snapshots** (more historical points for chart range testing)
- [x] **Dynamic factory market symbols** (MarketsView fetches getSymbols for discovered markets and displays nice names like USDC / RWA in selector + selected label)
- [x] **Flash loan UI further polish** (total repay amount, available liquidity check with disable + warning, clearer onFlashLoan requirement note)
- [x] **Timelock queue helper UI** (MarketsView shows queue panel when timelock address is set in addresses.ts; buttons for queueSetReserveFactor / queueSetEMode / queueSetPaused)
- [x] **Additional flash + symbols audit tests** (MatrixMarketAuditFlashMore.t.sol: exact premium/reserves, liquidity exceed, paused, symbols consistency)
- [x] **Recent sample snapshots** (snapshots.json updated with Dec 2026-relative timestamps so 24h/7d range selectors filter real sample data)
- [x] **Audit stress tests** (MatrixMarketAuditStress.t.sol: zero-RF interest routing, high-util reserve withdrawal, multi-user share fairness, full close-factor seize bounds, exact util-cap)
- [x] **Live rate curve samples** (MarketsView now calls getRatesAtUtilization at 0/50/80/95% and displays real annualized rates)
- [x] **Position-aware Max + improved HF simulate** (Max uses userSupplyAssets / userBorrowAssets / collateralBalance; simulate approximates inverse-debt HF)
- [x] **HistoricalChart points toggle** (optional data-point circles + point-count status for better live/demo inspection)
- [x] **Expanded formal verification notes** (AUDIT-NOTES.md updated with stress coverage and additional candidates)
- [x] **Factory market symbols helper** (MatrixFactory.getMarketSymbols for easier frontend discovery)
- [x] **E-mode + reserve factor audit tests** (MatrixMarketAuditEModeRF.t.sol: RF accrual under e-mode, routing independence, higher LLTV + RF)
- [x] **E-mode bounds fuzz tests** (MatrixMarketFuzzEModeBounds.t.sol: valid/invalid LLTV ranges, maxBorrow scaling)
- [x] **Risk warning banner** (MarketsView shows caution/critical banner for HF < 1.2 or util > 85%)
- [x] **Multi-market Sepolia testing guide** (docs/MULTI-MARKET-SEPOLIA.md with step-by-step for factory + e-mode market)
- [x] **Edge-case audit tests** (MatrixMarketAuditEdges.t.sol: exact util cap, debt ceiling under e-mode, flash premium to reserves, share rounding fairness, multi-user RF fairness, e-mode liquidation capacity)
- [x] **Indexer frontend export** (backend/indexer.ts now optionally writes normalized snapshots to frontend/public/snapshots.json via FRONTEND_SNAPSHOTS=1 for live chart testing)
- [x] **Factory full market info** (MatrixFactory.getFullMarketInfo returns base/effective LLTV, caps, ceiling, reserves, paused for richer risk dashboards)
- [x] **Sepolia E2E checklist** (docs/SEPOLIA-E2E-CHECKLIST.md covering multi-market flows, flash, Timelock, risk observations for the testing window)
- [x] **Factory batch market info** (MatrixFactory.getAllMarketsFullInfo returns parallel arrays for efficient multi-market discovery and dashboards)
- [x] **More edge audit tests** (MatrixMarketAuditMoreEdges.t.sol: RF=0 routing, max RF, exact reserves withdraw, e-mode ceiling binding, flash RF independence, factory multi-market isolation)
- [x] **Additional invariant tests** (MatrixMarketAuditInvariantsMore.t.sol: index monotonicity, shares stable on pure accrual, HF bounds after max borrow, hard util cap)
- [x] **Frontend close-factor display** (MarketsView risk indicators now show getCloseFactor for better liquidation awareness during testing)
- [x] **Mainnet readiness stub** (docs/MAINNET-READINESS-STUB.md with checklist, placeholder address table, and deploy sequence) — restored and expanded
- [x] **Factory aggregate reserves view** (getAggregateReserves sums protocolReserves across all markets for protocol-wide monitoring)
- [x] **Liquidation accuracy audit tests** (MatrixMarketAuditLiquidationMore.t.sol: seize matches estimateSeize, close-factor switch at 0.95 HF, incentive bounds, seize ≤ collateral, fuzz for positive seize)
- [x] **Frontend multi-market overview** (MarketsView renders batch getAllMarketsFullInfo as compact risk cards: e-mode, RF, reserves, paused)
- [x] **Expanded Timelock queue helpers** (additional buttons for queueSetDebtCeiling and queueSetLiquidationIncentive)
- [x] **Aggregate reserves + isolation audit tests** (MatrixMarketAuditAggregate.t.sol: sum across markets matches getAggregateReserves, markets isolated)
- [x] **Flash receiver validation guidance** (docs/FLASH-RECEIVER-VALIDATION.md + MarketsView address/liquidity/premium checks + onFlashLoan note)
- [x] **Audit notes restoration** (AUDIT-NOTES.md restored with aggregate and stress coverage)
- [x] **View constraint audit tests** (MatrixMarketAuditViews.t.sol: available-to-borrow respects HF/liq/util/ceiling, distance-to-liq zero when unhealthy, rates consistent with IRM, fuzz avail ≤ maxBorrow)
- [x] **Risk dashboard further polish** (available-to-borrow + distance-to-liquidation cards; aggregate reserves display; Max Borrow uses getAvailableToBorrow)
- [x] **Factory ABI + frontend aggregate reserves** (getAggregateReserves added to MATRIX_FACTORY_ABI; MarketsView displays protocol-wide reserves)
- [x] **Expanded sample snapshots** (additional recent points in snapshots.json for better chart range testing)
- [x] **Deploy checks refinement** (docs/DEPLOY-CHECKS.md updated with new view tests and aggregate verification steps)
- [x] **Isolation / debt ceiling audit tests** (MatrixMarketAuditIsolation.t.sol: ceiling binds available-to-borrow, multi-user remaining capacity, e-mode + ceiling, fuzz never exceeded, unlimited when zero)
- [x] **Multi-market overview cards rendering** (MarketsView parses getAllMarketsFullInfo into clickable cards showing LLTV, RF, reserves, paused status; selected highlight)
- [x] **Further expanded snapshots** (additional recent points for denser 24h/7d chart testing)
- [x] **Address book + mainnet stub updates** (isolation notes, overview cards, expanded sample data references)
- [x] **Factory batch symbols view** (getAllMarketSymbols returns parallel loan/coll symbol arrays for efficient frontend labeling)
- [x] **Interest routing audit tests** (MatrixMarketAuditInterestRouting.t.sol: exact RF split on accrual, zero-RF all-to-suppliers, multi-user share fairness after interest, RF independence of flash)
- [x] **Real multi-market symbols in UI** (MarketsView uses getAllMarketSymbols for selector + overview cards; no more hardcoded placeholders when factory is set)
- [x] **Risk dashboard caps/ceiling/incentive** (supply/borrow caps, debt ceiling, liquidation incentive displayed in cards and overview)
- [x] **Expanded Timelock queue helpers** (queueSetCaps and queueWithdrawReserves buttons added for fuller governance testing)

## In Progress / Next

- [ ] Full audit readiness (more edge-case tests, invariants, formal verification notes — stress + e-mode/RF + bounds fuzz + edges + more edges + invariants + liquidation accuracy + aggregate + **view constraints** + **isolation** + **interest routing** added; professional audit still required)
- [ ] More RWA markets on mainnets (deploy via factory; see MAINNET-READINESS-STUB.md)
- [ ] Live historical charts serving (host snapshots.json or indexer endpoint — frontend now auto-fetches and labels status; sample data ready and range-tested with extra points; points toggle added; indexer can write frontend file)
- [ ] Actual mainnet deploys + address book population
- [ ] Full Timelock integration with market admin functions (ownership transfer + frontend queue helper UI — helper panel now present with more actions including caps and reserves withdraw; needs live address)
- [ ] Frontend flash loan UI further polish (receiver validation against onFlashLoan support — current version has liquidity + total repay checks + docs)
- [ ] Dynamic factory market discovery symbols (fetch getMarketDetails / getSymbols for nice names once factory set — implemented + factory helper + full info + batch view + overview + **batch symbols** added)

## Testing Window

**Dec 29 morning EST** — User available for end-to-end testing on Sepolia.
Use the **fixed** DeploySepoliaTest.s.sol for a fresh multi-market stack (includes e-mode market). Update addresses.ts factory and (optionally) timelock fields after deploy for dynamic discovery + queue helpers + multi-market overview cards + **real symbols**. Full MarketsView (restored) with color-coded risk indicators + warning banner + close factor + **available-to-borrow + distance-to-liq** + **caps/ceiling/incentive** + multi-market overview cards (with symbols) + aggregate reserves, live rate curve, position-aware Max (now uses available-to-borrow), improved HF simulate, chart range selector + points toggle (with expanded recent sample data), flash premium/total/liquidity checks + receiver note, symbols for factory markets, and expanded Timelock queue panel (now includes caps + withdraw reserves) available after Vercel redeploy. See docs/MULTI-MARKET-SEPOLIA.md, docs/SEPOLIA-E2E-CHECKLIST.md, docs/FLASH-RECEIVER-VALIDATION.md, and docs/DEPLOY-CHECKS.md. Mainnet path outlined in docs/MAINNET-READINESS-STUB.md.

Last updated: 2026-12-30 (batch symbols + interest routing tests + risk dashboard caps/ceiling/incentive + expanded Timelock helpers for continued Sepolia testability and parity)
