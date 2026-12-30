# Factory Operational Helpers

## pauseAll

Emergency function to pause or unpause all deployed markets in one transaction.

```solidity
function pauseAll(bool _paused) external onlyOwner
```

Useful for protocol-wide risk response. Emits MarketsPaused.

## getAggregateAvailableLiquidity

View that sums availableLiquidity across all markets.

```solidity
function getAggregateAvailableLiquidity() external view returns (uint256 total)
```

Complements getAggregateReserves for protocol-wide monitoring dashboards.

## Related

- getAllMarketsUtilization
- getAllMarketsFullInfo
- Multi-market isolation tests in contracts/test/MatrixMarketAuditMultiIsolation.t.sol

These helpers improve operational readiness for mainnet RWA deployments and Sepolia multi-market testing.
