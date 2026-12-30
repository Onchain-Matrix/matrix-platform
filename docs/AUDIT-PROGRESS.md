# Audit Progress Notes — Onchain Matrix

Toward full Aave V3 / Morpho parity and professional audit readiness.

## Completed This Cycle

- RF stress fuzzing (MatrixMarketFuzzRFStress.t.sol): HF stability under RF changes, e-mode capacity preservation, liquidation under e-mode+RF, supply rate bounds.
- Factory batch available liquidity view for richer multi-market risk dashboards.
- Post-deploy CheckMultiMarket script for operational verification.
- Historical chart 90d range + improved status for denser testing data.
- Existing suites cover: isolation, multi-isolation, e-mode/flash, interest routing, liquidation edges, invariants, views, governance fuzz, etc.

## Remaining High-Priority for Audit

- More extreme utilization + simultaneous multi-user fuzz (supply/borrow/liquidate races).
- Oracle deviation / stale price handling edge cases (DualOracle already present).
- Upgrade safety: storage layout checks for UUPS (use OZ upgrades plugin).
- Formal verification candidates:
  - Health factor never decreases on healthy actions (borrow/supply coll).
  - Reserves only increase from interest (RF share) and flash premiums.
  - Close factor correctly switches at SEVERE_HF_THRESHOLD.
  - E-mode only raises capacity; never lowers base LLTV.
- Flash loan reentrancy / callback failure paths (already partially covered).
- Debt ceiling + caps interaction under e-mode (covered in some tests; more fuzz welcome).

## Invariants to Maintain

1. `healthFactor(user) >= 1e18` after any borrow or collateral withdraw by that user.
2. `availableLiquidity() >= 0` and equals supply - borrow (accounting for reserves).
3. Protocol reserves only grow from RF share of interest and flash premiums; never decrease except via authorized withdrawReserves.
4. Utilization never exceeds UTILIZATION_CAP on successful borrow.
5. E-mode LLTV >= base LLTV when enabled.

## Next Steps

- Professional audit engagement once Sepolia e2e is green.
- Mainnet address book population + Deploy scripts with real oracles/IRMs.
- Consider Morpho Blue-style IRM modularity if further customization needed.
- Indexer-driven live snapshots for production charts.

Last updated: 2026-12-30
