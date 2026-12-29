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

## In Progress / Next

- [ ] Flash loans (Aave-style)
- [ ] E-mode / correlated asset efficiency (Morpho/Aave)
- [ ] Governance / timelock for parameters
- [ ] More RWA markets on mainnets
- [ ] Historical rate / utilization charts (backend + frontend)
- [ ] Full audit readiness (more edge-case tests, fuzzing)
- [ ] Position distance-to-liquidation metric (%) [done]

## Preferred Focus Areas (per run)

Supply/borrow caps, better rate display, multi-market support, liquidation UI, more tests, better risk metrics.

Last updated: 2026-12-29
