# Onchain Matrix Roadmap — Path to Aave V3 / Morpho Parity

## Completed

- [x] Isolated lending markets with index-based interest accrual
- [x] Health factor checks, variable close factor (50% / 100% below 0.95 HF), configurable liquidation incentive
- [x] Supply / borrow caps + debt ceiling (isolation-style)
- [x] Utilization cap (95%)
- [x] Reserve factor
- [x] Two-slope interest rate model (kink)
- [x] Accrued user position views (pending interest simulated)
- [x] Risk indicators: HF, current LTV, liquidation price, borrow capacity, low-HF / high-util warnings, distance-to-liquidation
- [x] Market snapshot + annualized rates (simple + continuous compounding display)
- [x] Multi-market support in frontend (selector + overview)
- [x] Liquidation UI with close factor, seize estimate, accrued metrics, dynamic incentive display
- [x] Basic risk tests (MatrixMarketRisk.t.sol)
- [x] Comprehensive core test suite (supply/borrow/repay/withdraw/liquidate/caps/HF/debt ceiling)
- [x] Rate curve visualization in frontend (rates at 0/50/80/95% util) + getRatesAtUtilization
- [x] Debt ceiling remaining display + better risk dashboard
- [x] Indexer with multi-market / multi-chain snapshots
- [x] Upgradeable variants + factory
- [x] getDistanceToLiquidation view + frontend display (relative price buffer to HF=1)
- [x] Extra edge-case risk tests (rates-at-util, distance, debt ceiling)
- [x] Flash loans (Aave-style simple flashLoan with 9bps premium to protocol reserves)
- [x] Protocol reserves tracking (reserve factor + flash fees) + view
- [x] Debt ceiling enforcement in borrow
- [x] Flash loan + reserves + debt ceiling enforcement tests
- [x] Frontend ABI updated for flash loans and protocol reserves
- [x] Indexer now collects market snapshots to snapshots.json for historical charts (incl. continuous APYs)
- [x] Historical rate / utilization charts UI (SVG chart in MarketsView, ready for snapshots.json)
- [x] Additional edge-case tests (util cap, pause, caps, max liquidatable)
- [x] Audit-oriented edge-case tests (accrual + reserves, multi-user, util exact, distance accuracy, debt ceiling strict)
- [x] Dec 29 AM EST testing checklist created

## In Progress / Next

- [ ] E-mode / correlated asset efficiency (Morpho/Aave)
- [ ] Governance / timelock for parameters
- [ ] More RWA markets on mainnets
- [ ] Historical rate / utilization charts — wire to live snapshots.json serving
- [ ] Full audit readiness (more edge-case tests, fuzzing)
- [ ] Better rate display (simple vs continuous clearer) + utilization headroom + risk level badge
- [ ] Mainnet deployment readiness and actual deploys

## Testing Window

**Dec 29 morning EST** — User available for end-to-end testing on Sepolia.
See `docs/TESTING-DEC29.md` for the checklist.

## Preferred Focus Areas (per run)

Multi-market factory, configurable reserve factor, e-mode, historical charts, audit tests, governance stubs, mainnet readiness, risk dashboard polish.

Last updated: 2026-12-29
