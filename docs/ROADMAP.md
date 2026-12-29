# Onchain Matrix Roadmap — Path to Aave V3 / Morpho Parity

## Completed

[... previous items ...]

- [x] **Fixed one-shot Sepolia deploy** (DeploySepoliaTest.s.sol now uses correct MatrixFactory(impl, owner) constructor + deploys second market via deployMarketFull with e-mode; Timelock delay set to 1h for testing)
- [x] **New audit tests for factory full deploy** (MatrixMarketFactoryFull.t.sol: param setting, e-mode on/off, ownership)
- [x] **Historical chart time labels** (first/last timestamps for better live/demo distinction)
- [x] **Risk dashboard further polish** (color-coded Health Factor: green >1.5, yellow >1.05, red ≤1.05; util warning color)

## In Progress / Next

- [ ] Full audit readiness (more edge-case tests, invariants, formal verification notes)
- [ ] More RWA markets on mainnets (deploy via factory)
- [ ] Live historical charts serving (host snapshots.json or indexer endpoint — frontend now auto-fetches and labels status)
- [ ] Actual mainnet deploys + address book population
- [ ] Full Timelock integration with market admin functions
- [ ] Frontend flash loan UI polish

## Testing Window

**Dec 29 morning EST** — User available for end-to-end testing on Sepolia.
Use the **fixed** DeploySepoliaTest.s.sol for a fresh multi-market stack (includes e-mode market). Update addresses.ts factory field after deploy for dynamic discovery. Color-coded risk indicators and chart time labels available after Vercel redeploy.

Last updated: 2026-12-30 (Sepolia multi-market deploy fix + factory tests + risk/chart polish)
