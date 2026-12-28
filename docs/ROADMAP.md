# Onchain Matrix Roadmap

Goal: reach feature and safety parity with Aave / Morpho-style isolated markets.

## Done
- Isolated market with supply, borrow, repay, collateral, liquidation
- DualOracle (Chainlink + secondary, divergence check)
- Two-slope InterestRateModel with supply rate
- Index-based interest accrual
- Utilization cap (95%)
- ERC-4626 vault (upgradeable) that supplies into the market
- UUPS upgradeable Market + Vault
- Health factor checks
- Variable close factor (50% normal, 100% when HF <= 0.95) — Aave-style
- Frontend: positions, utilization, history, vault deposit/redeem, repay, withdraw
- Backend: indexer + keeper scripts
- Sepolia upgradeable deployment live

## In Progress
- Live rate display on frontend
- Better event decoding
- More RWA collateral addresses

## Next
- Supply and borrow caps (owner configurable)
- Multi-market support (separate markets per collateral)
- Subgraph or dedicated indexer for history
- Liquidation UI for keepers
- Reserve factor configurable by owner
- Chainlink Automation for liquidations
- Mainnet deployments (Ethereum, BNB, Base)
- Audit preparation (tests, formal specs, invariant checks)

## Later
- Governance token + timelock
- Isolation mode / eMode-style efficiency for correlated assets
- Flash loans
- Full risk dashboard
