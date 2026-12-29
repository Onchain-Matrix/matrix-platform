# Audit Readiness Notes

Toward full Aave V3 / Morpho parity and production readiness.

## Current Coverage
- Core actions (supply/borrow/repay/withdraw/collateral/liquidate) with index-based accrual
- Caps, debt ceiling, utilization cap, pause
- E-mode for correlated assets
- Reserve factor + protocol reserves + flash loan premium (9 bps)
- Variable close factor (50% / 100% at HF < 0.95)
- UUPS upgradeable + factory
- Timelock stub with helpers + cancel
- Extensive unit / fuzz / edge tests (see contracts/test/)

## Recommended Next for Audit
- Formal verification of health factor / close factor / seize math (e.g., Certora or Foundry invariants)
- Multi-user simultaneous actions and interest accrual precision under high util
- Oracle failure modes (stale price, zero price)
- Flash loan reentrancy / callback safety (already nonReentrant + balance check)
- Storage layout verification for future upgrades
- Gas optimization review
- External audit engagement after more RWA markets deployed

## Formal Verification Candidates
- `healthFactor >= 1e18` after borrow / withdrawCollateral
- Close factor logic matches HF threshold
- Shares * index consistency after accrue + actions
- Reserves = RF * interest + flash premiums
- Utilization never exceeds 95% post-borrow

Last updated: 2026-12-29
