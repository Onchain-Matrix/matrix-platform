# Audit Notes

## Coverage Summary (as of 2026-12-30)

Core actions (supply/borrow/repay/withdraw/collateral/liquidate), interest accrual + reserve split, flash loans (9 bps premium), e-mode LLTV, caps, debt ceiling, utilization cap, pause, close factor, UUPS upgrade authorization, and factory tracking are exercised by:

- MatrixMarketAudit.t.sol / AuditExtra.t.sol / AuditMore.t.sol / AuditFinal.t.sol / AuditStress.t.sol / **AuditEdges.t.sol** / **AuditMoreEdges.t.sol** (new: RF=0 full routing, max RF bounds, exact reserves withdraw, e-mode vs debt ceiling, flash premium RF-independence, multi-market isolation via factory)
- MatrixMarketRisk.t.sol / RiskExtra.t.sol
- MatrixMarketFuzz.t.sol / FuzzExtra.t.sol / FuzzGovernance.t.sol / FuzzEModeBounds.t.sol
- MatrixMarketInvariants.t.sol / **AuditInvariantsMore.t.sol** (new: index monotonicity, shares unchanged by pure accrual, HF ≥ 1 after max borrow, util cap hard bound)
- MatrixMarketEMode.t.sol
- MatrixMarketLiquidationEdge.t.sol
- MatrixMarketAvailable.t.sol
- MatrixMarketCoreParity.t.sol
- MatrixMarketFactory.t.sol / MatrixMarketFactoryFull.t.sol / MatrixTimelock.t.sol / MatrixTimelockIntegration.t.sol / MatrixMarketUUPS.t.sol / MatrixMarketSymbols.t.sol
- MatrixMarketAuditFlash.t.sol / AuditFlashMore.t.sol

## Formal Verification Candidates
- Index monotonicity and share-asset consistency under concurrent accrual (partially covered by new invariant tests)
- Health factor never drops below 1 after a successful borrow or collateral withdraw
- Close-factor enforcement and seize amount ≤ collateral
- Flash loan premium always accrues to protocolReserves and balance invariant holds
- Utilization cap and debt ceiling cannot be exceeded
- Multi-user interest is strictly proportional to supply shares (even after long accrual periods)
- Shares unchanged by pure interest accrual (assets grow via index) — covered
- Reserve factor of 0 routes 100% of interest to suppliers; non-zero correctly splits to protocolReserves — covered
- Reserve withdrawal never exceeds availableLiquidity() — covered
- Full close factor (HF < 0.95) allows 100% debt repayment with seize ≤ collateral
- Factory-deployed markets are fully isolated (RF/e-mode/caps independent)

## Known Limitations / Next
- Interest accrual in views is based on last accrued indices (callers should accrueInterest or accept slight staleness)
- No isolation mode debt ceiling per collateral beyond the single debtCeiling
- No multi-asset collateral in one market (by design for isolated markets)
- Timelock is a stub with helpers (incl. ownership transfer); full DAO integration still open
- Frontend rate curve and Max buttons now use live contract data where possible (position-aware Max, getRatesAtUtilization samples, close factor display)
- Batch factory views (getAllMarketsFullInfo) available for efficient multi-market dashboards

Recommend professional audit before mainnet TVL > $1M. See docs/MAINNET-READINESS-STUB.md.
