# Audit Notes

## Coverage Summary (as of 2026-12-30)

Core actions (supply/borrow/repay/withdraw/collateral/liquidate), interest accrual + reserve split, flash loans (9 bps premium), e-mode LLTV, caps, debt ceiling, utilization cap, pause, close factor, UUPS upgrade authorization, and factory tracking are exercised by:

- MatrixMarketAudit.t.sol / AuditExtra.t.sol / AuditMore.t.sol / AuditFinal.t.sol / **AuditStress.t.sol** (new: zero RF full interest to suppliers, reserve withdrawal under high util, multi-user share fairness after long accrual, full close factor + seize bounds, exact util cap enforcement)
- MatrixMarketRisk.t.sol / RiskExtra.t.sol
- MatrixMarketFuzz.t.sol / FuzzExtra.t.sol / FuzzGovernance.t.sol
- MatrixMarketInvariants.t.sol
- MatrixMarketEMode.t.sol
- MatrixMarketLiquidationEdge.t.sol
- MatrixMarketAvailable.t.sol
- MatrixMarketCoreParity.t.sol
- MatrixMarketFactory.t.sol / MatrixTimelock.t.sol / MatrixMarketUUPS.t.sol / MatrixMarketSymbols.t.sol
- MatrixMarketAuditFlash.t.sol / AuditFlashMore.t.sol

## Formal Verification Candidates
- Index monotonicity and share-asset consistency under concurrent accrual
- Health factor never drops below 1 after a successful borrow or collateral withdraw
- Close-factor enforcement and seize amount ≤ collateral
- Flash loan premium always accrues to protocolReserves and balance invariant holds
- Utilization cap and debt ceiling cannot be exceeded
- Multi-user interest is strictly proportional to supply shares (even after long accrual periods)
- Shares unchanged by pure interest accrual (assets grow via index)
- Reserve factor of 0 routes 100% of interest to suppliers; non-zero correctly splits to protocolReserves
- Reserve withdrawal never exceeds availableLiquidity()
- Full close factor (HF < 0.95) allows 100% debt repayment with seize ≤ collateral

## Known Limitations / Next
- Interest accrual in views is based on last accrued indices (callers should accrueInterest or accept slight staleness)
- No isolation mode debt ceiling per collateral beyond the single debtCeiling
- No multi-asset collateral in one market (by design for isolated markets)
- Timelock is a stub with helpers (incl. ownership transfer); full DAO integration still open
- Frontend rate curve and Max buttons now use live contract data where possible (position-aware Max, getRatesAtUtilization samples)

Recommend professional audit before mainnet TVL > $1M.
