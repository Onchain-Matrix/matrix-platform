# Mainnet Deployment Readiness Checks

Use this checklist before any mainnet deploy of MatrixMarketUpgradeable, MatrixFactory, or MatrixTimelock.

## Pre-Deploy

- [ ] Run full Foundry test suite: `forge test --match-contract MatrixMarket -vv`
- [ ] Confirm coverage of audit tests (MatrixMarketAudit*.t.sol including Views, Aggregate, EModeRF, Edges, MoreEdges, InvariantsMore, LiquidationMore, Flash*, Fuzz*, Invariants, LiquidationEdge, Available, CoreParity, UUPS, Factory, Timelock)
- [ ] Verify InterestRateModel parameters are conservative for the target market
- [ ] Confirm oracle is dual or Chainlink with heartbeat checks (DualOracle / ChainlinkOracle)
- [ ] Tokens are verified, non-rebasing, and have sufficient decimals handling
- [ ] Owner key is secured (hardware wallet or multi-sig); plan Timelock ownership transfer

## Deploy Script

- Prefer `DeployFactory.s.sol` or `DeploySepoliaTest.s.sol` adapted for mainnet
- Use `deployMarketFull` for one-shot RF / caps / debt ceiling / e-mode
- Record implementation, proxy, factory, timelock, and oracle addresses

## Post-Deploy Verification

- [ ] Call `getMarketDetails()` and confirm loan/coll symbols, LLTV, RF, e-mode status
- [ ] Call `getMarketSnapshot()` and confirm initial zero state
- [ ] Call `getAllMarketsFullInfo` / `getAggregateReserves` for multi-market consistency
- [ ] Test supply / supplyCollateral / borrow / repay on a small amount with the owner
- [ ] Confirm flash loan with FlashLoanReceiver works and premium accrues to protocolReserves
- [ ] Set and verify caps, debt ceiling, pause, liquidation incentive via owner or Timelock
- [ ] Update `frontend/config/addresses.ts` and `docs/ADDRESS_BOOK.md`
- [ ] Verify contracts on Etherscan / Basescan / BscScan
- [ ] Redeploy frontend so MarketsView reflects new addresses, dynamic factory discovery, available-to-borrow, distance-to-liq, and aggregate reserves

## Risk Parameters (recommended starting points for RWA)

| Parameter              | Conservative | Moderate |
|------------------------|--------------|----------|
| Base LLTV              | 65–75%      | 75–80%  |
| E-mode LLTV            | 80–85%      | 85–90%  |
| Reserve Factor         | 10–15%      | 10%      |
| Utilization Cap        | 95% (fixed)  | 95%      |
| Liquidation Incentive  | 5–8%        | 5%       |
| Debt Ceiling           | Set low initially | Scale with TVL |

## Timelock

- Deploy MatrixTimelock with ≥2 day delay on mainnet
- Transfer market ownership to Timelock
- Use queue helpers (queueSetReserveFactor, queueSetEMode, queueSetCaps, etc.)
- Test cancel + execute flow on testnet first

## Monitoring

- Indexer (`backend/indexer.ts`) collecting snapshots for historical charts
- Alert on HF < 1.05, util > 90%, large liquidations
- Track protocolReserves (per market + aggregate) and available liquidity

See also `docs/MAINNET-READINESS-STUB.md` and `docs/AUDIT-NOTES.md`.
