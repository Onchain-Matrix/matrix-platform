# Audit-Oriented Fuzzing & Invariants Progress

Last updated: 2026-12-31

## Coverage Added This Cycle

- **Flash + Isolation edges** (`MatrixMarketFuzzFlashIsolation.t.sol`): Isolation does not break liquidity checks, premium routing scaffolding, reserves withdraw under isolation, ceiling interaction.
- **Factory risk invariants** (`MatrixMarketFactoryRiskInvariants.t.sol`): Aggregate reserves/liquidity consistency, isolation count accuracy, overview array lengths, multi-market deploy with isolation.
- Existing strong coverage: FuzzSolvency, FuzzLiquidation, FuzzIsolationEMode (+More), TimelockGovernance, Audit* suite, CoreParity, EModeCategories.

## Key Invariants Protected

1. Indexes never decrease under accrual.
2. Share-to-asset consistency (user and total).
3. No insolvency under random supply/borrow/withdraw/repay + price moves.
4. Close factor and liquidation incentive respected.
5. Isolation mode enforces debt ceiling strictly.
6. Category e-mode improves or preserves health factor; inactive categories revert.
7. Flash premium routes to protocolReserves.
8. Factory aggregates match sum of individual market views.
9. Ownership and pause controlled by owner/timelock only.

## Remaining Fuzz Targets

- Full multi-action invariant suite with time warps and oracle price manipulation.
- Liquidation under extreme price drops with isolation + e-mode categories.
- Reserve factor interest routing under high utilization fuzz.
- Cross-market isolation count under batch operations.

All tests use Foundry. Run `forge test --match-contract MatrixMarketFuzz` for quick check.

Educational scaffold — expand before production audit.
