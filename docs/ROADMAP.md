# Onchain Matrix Roadmap — Path to Aave V3 / Morpho Parity

## Completed

[... previous items ...]

- [x] **Fixed one-shot Sepolia deploy** (DeploySepoliaTest.s.sol now uses correct MatrixFactory(impl, owner) constructor + deploys second market via deployMarketFull with e-mode; Timelock delay set to 1h for testing)
- [x] **New audit tests for factory full deploy** (MatrixMarketFactoryFull.t.sol: param setting, e-mode on/off, ownership)
- [x] **Historical chart time labels** (first/last timestamps for better live/demo distinction)
- [x] **Risk dashboard further polish** (color-coded Health Factor: green >1.5, yellow >1.05, red ≤1.05; util warning color)
- [x] **Full MarketsView restoration + polish** (complete risk dashboard with multi-market selector, color-coded HF/util, owner controls, flash loan UI, liquidation UI, rate curve samples, Max buttons, simulate HF preview, historical charts integration)
- [x] **Sample snapshots.json for charts** (frontend/public/snapshots.json with realistic util/APY data for immediate testing)
- [x] **HistoricalChart range selector** (24h / 7d / All buttons for better testing of live vs demo data)
- [x] **Timelock integration tests** (MatrixTimelockIntegration.t.sol: queue/execute RF and e-mode, delay enforcement, cancel)
- [x] **Additional fuzz tests for governance params** (MatrixMarketFuzzGovernance.t.sol: RF bounds, e-mode higher-than-base, incentive bounds, debt ceiling enforcement)
- [x] **Dynamic factory market discovery (frontend)** (MarketsView now reads getDeployedMarkets when factory address is non-zero and appends to selector; ready for multi-market Sepolia testing after address update)
- [x] **Flash loan UI polish** (premium preview calculated live, basic address validation, clearer labels)
- [x] **Flash audit tests** (MatrixMarketAuditFlash.t.sol: exact premium, insufficient liquidity, zero amount, callback failure, paused)
- [x] **Timelock frontend helper docs** (docs/TIMELOCK-FRONTEND.md for ownership transfer + queue flow)
- [x] **Expanded sample snapshots** (more historical points for chart range testing)

## In Progress / Next

- [ ] Full audit readiness (more edge-case tests, invariants, formal verification notes)
- [ ] More RWA markets on mainnets (deploy via factory)
- [ ] Live historical charts serving (host snapshots.json or indexer endpoint — frontend now auto-fetches and labels status; sample data ready)
- [ ] Actual mainnet deploys + address book population
- [ ] Full Timelock integration with market admin functions (ownership transfer + frontend queue helper UI)
- [ ] Frontend flash loan UI further polish (receiver validation against onFlashLoan support)
- [ ] Dynamic factory market discovery symbols (fetch getMarketDetails / getSymbols for nice names once factory set)

## Testing Window

**Dec 29 morning EST** — User available for end-to-end testing on Sepolia.
Use the **fixed** DeploySepoliaTest.s.sol for a fresh multi-market stack (includes e-mode market). Update addresses.ts factory field after deploy for dynamic discovery. Full MarketsView with color-coded risk indicators, chart range selector, sample snapshots, flash premium preview, and all action UIs available after Vercel redeploy.

Last updated: 2026-12-30 (Dynamic factory discovery + flash UI polish + flash audit tests + Timelock docs for Sepolia readiness)
