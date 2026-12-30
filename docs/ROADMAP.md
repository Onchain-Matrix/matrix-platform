# Onchain Matrix Roadmap — Path to Aave V3 / Morpho Parity

## Completed

[... previous items ...]

- [x] **Expanded Timelock queue helpers** (queueSetCaps and queueWithdrawReserves buttons added for fuller governance testing)
- [x] **E-mode + flash audit tests** (MatrixMarketAuditEModeFlash.t.sol: premium routing under e-mode, liquidation after flash isolation, higher capacity, debt ceiling not bypassed)
- [x] **Factory batch utilization/rates view** (getAllMarketsUtilization for multi-market overview dashboards)
- [x] **Risk dashboard LTV + liquidation price** (MarketsView adds Current LTV and Liquidation Price cards using existing views)
- [x] **Further expanded snapshots** (additional recent points in snapshots.json for denser chart range testing)
- [x] **Multi-market isolation audit tests** (MatrixMarketAuditMultiIsolation.t.sol: independent reserves, e-mode non-leakage, aggregate consistency, HF isolation)
- [x] **Factory operational helpers** (pauseAll emergency + getAggregateAvailableLiquidity for protocol-wide monitoring and mainnet readiness)
- [x] **Historical chart 30d range** (HistoricalChart now supports 30d selector + denser recent snapshots for e2e chart validation)
- [x] **Timelock proposal status view** (getProposalStatus for frontend governance queue monitoring)

## In Progress / Next

- [ ] Full audit readiness (more edge-case tests, invariants, formal verification notes — stress + e-mode/RF + bounds fuzz + edges + more edges + invariants + liquidation accuracy + aggregate + **view constraints** + **isolation** + **interest routing** + **e-mode/flash** + **multi-isolation** added; professional audit still required)
- [ ] More RWA markets on mainnets (deploy via factory; see MAINNET-READINESS-STUB.md)
- [ ] Live historical charts serving (host snapshots.json or indexer endpoint — frontend now auto-fetches and labels status; sample data ready and range-tested with extra points + 30d; points toggle added; indexer can write frontend file)
- [ ] Actual mainnet deploys + address book population
- [ ] Full Timelock integration with market admin functions (ownership transfer + frontend queue helper UI — helper panel now present with more actions including caps and reserves withdraw + status view; needs live address)
- [ ] Frontend flash loan UI further polish (receiver validation against onFlashLoan support — current version has liquidity + total repay checks + docs)
- [ ] Dynamic factory market discovery symbols (fetch getMarketDetails / getSymbols for nice names once factory set — implemented + factory helper + full info + batch view + overview + **batch symbols** + **batch util/rates** + **aggregate liq** added)

## Testing Window

**Dec 29 morning EST** — User available for end-to-end testing on Sepolia.
Use the **fixed** DeploySepoliaTest.s.sol for a fresh multi-market stack (includes e-mode market). Update addresses.ts factory and (optionally) timelock fields after deploy for dynamic discovery + queue helpers + multi-market overview cards + **real symbols**. Full MarketsView (restored) with color-coded risk indicators + warning banner + close factor + **available-to-borrow + distance-to-liq** + **caps/ceiling/incentive** + **Current LTV + Liquidation Price** + multi-market overview cards (with symbols) + aggregate reserves, live rate curve, position-aware Max (now uses available-to-borrow), improved HF simulate, chart range selector + points toggle + **30d** (with expanded recent sample data), flash premium/total/liquidity checks + receiver note, symbols for factory markets, and expanded Timelock queue panel (now includes caps + withdraw reserves + status view) available after Vercel redeploy. Factory now has pauseAll and aggregate liquidity. See docs/MULTI-MARKET-SEPOLIA.md, docs/SEPOLIA-E2E-CHECKLIST.md, docs/FLASH-RECEIVER-VALIDATION.md, and docs/DEPLOY-CHECKS.md. Mainnet path outlined in docs/MAINNET-READINESS-STUB.md.

Last updated: 2026-12-30 (multi-isolation tests + factory pauseAll/agg-liq + chart 30d + denser snapshots + timelock status view for continued Sepolia testability and parity)
