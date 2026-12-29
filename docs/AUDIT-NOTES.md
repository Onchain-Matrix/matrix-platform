# Audit Notes

## Coverage Summary (as of 2026-12-30)

Core actions (supply/borrow/repay/withdraw/collateral/liquidate), interest accrual + reserve split, flash loans (9 bps premium), e-mode LLTV, caps, debt ceiling, utilization cap, pause, close factor, UUPS upgrade authorization, and factory tracking are exercised by:

- MatrixMarketAudit.t.sol / AuditExtra.t.sol / AuditMore.t.sol / **AuditFinal.t.sol** (new: exact util cap, multi-user share consistency after interest, flash balance+premium invariant, e-mode disable while unhealthy, pause blocks liquidate, debt ceiling exact, available-to-borrow at util cap)
- MatrixMarketRisk.t.sol / RiskExtra.t.sol
- MatrixMarketFuzz.t.sol / FuzzExtra.t.sol
- MatrixMarketInvariants.t.sol
- MatrixMarketEMode.t.sol
- MatrixMarketLiquidationEdge.t.sol
- MatrixMarketAvailable.t.sol
- MatrixMarketCoreParity.t.sol
- MatrixMarketFactory.t.sol / MatrixTimelock.t.sol / MatrixMarketUUPS.t.sol / MatrixMarketSymbols.t.sol

## Formal Verification Candidates
- Index monotonicity and share-asset consistency under concurrent accrual
- Health factor never drops below 1 after a successful borrow or collateral withdraw
- Close-factor enforcement and seize amount ≤ collateral
- Flash loan premium always accrues to protocolReserves and balance invariant holds
- Utilization cap and debt ceiling cannot be exceeded
- Multi-user interest is strictly proportional to supply shares
- Shares unchanged by pure interest accrual (assets grow via index)

## Known Limitations / Next
- Interest accrual in views is based on last accrued indices (callers should accrueInterest or accept slight staleness)
- No isolation mode debt ceiling per collateral beyond the single debtCeiling
- No multi-asset collateral in one market (by design for isolated markets)
- Timelock is a stub with helpers (incl. ownership transfer); full DAO integration still open

Recommend professional audit before mainnet TVL > $1M.
