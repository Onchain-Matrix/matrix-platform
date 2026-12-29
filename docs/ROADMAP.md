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

## In Progress / Next

- [ ] Full audit readiness (more edge-case tests, invariants, formal verification notes)
- [ ] More RWA markets on mainnets (deploy via factory)
- [ ] Live historical charts serving (host snapshots.json or indexer endpoint — frontend now auto-fetches and labels status; sample data ready)
- [ ] Actual mainnet deploys + address book population
- [ ] Full Timelock integration with market admin functions (ownership transfer + frontend queue helper)
- [ ] Frontend flash loan UI polish (receiver validation, premium preview)
- [ ] Dynamic factory market discovery in frontend (once factory address is set)

## Testing Window

**Dec 29 morning EST** — User available for end-to-end testing on Sepolia.
Use the **fixed** DeploySepoliaTest.s.sol for a fresh multi-market stack (includes e-mode market). Update addresses.ts factory field after deploy for dynamic discovery. Full MarketsView with color-coded risk indicators, chart range selector, sample snapshots, and all action UIs available after Vercel redeploy.

Last updated: 2026-12-30 (Full MarketsView + charts polish + Timelock/fuzz tests for Sepolia readiness)
