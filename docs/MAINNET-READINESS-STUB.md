# Mainnet Readiness Stub

Placeholder checklist and sequence for Ethereum, BNB, and Base mainnet deployments once Sepolia testing is complete.

## Address Book (update after deploy)

| Chain     | Loan Token (USDC) | Collateral | Chainlink Feed | Market | Factory | Timelock |
|-----------|-------------------|------------|----------------|--------|---------|----------|
| Ethereum  | 0xA0b86991...     | WETH/RWA   | ETH/USD        | TBD    | TBD     | TBD      |
| BNB       | 0x8AC76a51...     | ETH/RWA    | ETH/USD        | TBD    | TBD     | TBD      |
| Base      | 0x833589fC...     | WETH/RWA   | ETH/USD        | TBD    | TBD     | TBD      |

Update `frontend/config/addresses.ts` after each deploy. Factory enables dynamic multi-market discovery + aggregate reserves + overview cards + **batch symbols** + **batch utilization/rates**.

## Deploy Sequence (per chain)

1. Deploy InterestRateModel, Oracle adapter (Chainlink or Dual), MatrixMarketUpgradeable implementation.
2. Deploy MatrixFactory(impl, owner).
3. Deploy MatrixTimelock(delay, owner) — recommend 2 days for mainnet.
4. Deploy first market via factory.deployMarketFull(...) with conservative RF, caps, optional e-mode for correlated pairs, and debt ceiling for isolation.
5. Transfer market ownership to Timelock.
6. Deploy additional RWA markets.
7. Verify all contracts, update address book, redeploy frontend.
8. Seed initial liquidity, set risk parameters via Timelock queue.

## Pre-Mainnet Checks

- [ ] Full test suite green (including aggregate reserves, e-mode, flash, liquidation accuracy, invariants, **view constraints / distance-to-liq**, rates consistency, **isolation / debt ceiling multi-constraint**, **interest routing exactness**, **e-mode + flash isolation**)
- [ ] Professional audit completed (current coverage is audit-oriented but not a substitute)
- [ ] Oracle freshness and heartbeat validated
- [ ] Utilization cap, debt ceiling, close factor, and RF routing verified on fork
- [ ] Timelock delay and execution tested (including caps and reserves withdraw)
- [ ] Frontend address book and factory discovery confirmed; risk dashboard shows available-to-borrow + distance-to-liq + aggregate reserves + multi-market overview cards + **real symbols + caps/ceiling/incentive + Current LTV + Liquidation Price**
- [ ] Indexer snapshots endpoint or static file for historical charts (sample data expanded with recent points)

## Remaining for Parity

- Live historical chart serving
- Additional RWA collateral markets
- Full governance (beyond Timelock stubs)
- Insurance / bad debt socialization (optional)
- Per-account e-mode categories (current is market-wide higher LLTV for correlated pairs)

See docs/DEPLOY-CHECKS.md for detailed verification steps.

Last updated: 2026-12-30 (added e-mode/flash tests, batch util/rates, LTV/liq-price display references)
