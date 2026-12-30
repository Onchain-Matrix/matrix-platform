# Audit Notes — Onchain Matrix Market

Audit-oriented test coverage toward Aave V3 / Morpho-like parity. Professional external audit still required before mainnet.

## Covered Areas

- Index-based interest accrual and reserve factor routing (including RF = 0 and max RF)
- Utilization hard cap (95%) enforcement
- Health factor, max borrow, close factor (50% vs 100% below 0.95 HF)
- Liquidation seize accuracy vs estimateSeize, incentive bounds, seize ≤ collateral
- E-mode higher LLTV, interaction with debt ceiling and RF
- Flash loan premium exactness, liquidity checks, callback failure, premium to reserves
- Caps, debt ceiling, pause
- Multi-market factory isolation and aggregate reserves sum
- Share rounding fairness, multi-user scenarios
- Index monotonicity, shares stable on pure accrual

## Test Files

- MatrixMarketAudit*.t.sol series (edges, stress, flash, e-mode/RF, liquidation, invariants, aggregate)
- Fuzz suites for governance params, e-mode bounds
- Factory full deploy and Timelock integration

## Candidates for Further Formal / Fuzz Work

- Continuous compounding edge cases over long time
- Oracle manipulation resistance (DualOracle)
- Upgrade path invariants (UUPS)
- Cross-market reserve accounting under concurrent interest

## Status

Substantial unit + fuzz coverage exists. Aggregate reserves and multi-market isolation tests added. Recommend professional audit before any mainnet capital.

Last updated: 2026-12-30
