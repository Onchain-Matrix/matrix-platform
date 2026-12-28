# Onchain Matrix Roadmap

Goal: reach feature and safety parity with Aave / Morpho-style isolated markets.

## Done
- Isolated market with supply, borrow, repay, collateral, liquidation
- DualOracle (Chainlink + secondary, divergence check)
- Two-slope InterestRateModel with supply rate
- Index-based interest accrual
- Utilization cap (95%)
- ERC-4626 vault (upgradeable) that supplies into the market
- UUPS upgradeable Market + Vault (full MatrixMarketUpgradeable restored with all risk views, caps, rates, indexes, and initialize matching factory)
- Health factor checks
- Variable close factor (50% normal, 100% when HF <= 0.95) — Aave-style
- Supply and borrow caps (owner configurable, 0 = unlimited) — now also on non-upgradeable MatrixMarket
- Configurable reserve factor (owner-settable, default 10%)
- Live rate display (borrow/supply APY) on frontend MarketsView (improved with continuous compounding approximation + simple annualized rates side-by-side)
- Better risk metrics (maxBorrow capacity, getPrice views, reserve factor, caps, oracle price, available capacity under caps, availableLiquidity, getCloseFactor, estimateSeize, getMarketSnapshot, availableUnderCaps, getUserPosition, getCurrentLTV, getLiquidationPrice, getAccruedUserPosition for pending interest, getBorrowCapacity combining health/liquidity/caps/utilization, getRiskIndicators, getAnnualizedRates)
- Frontend: positions, utilization, history, vault deposit/redeem, repay, withdraw, available liquidity & remaining caps display, multi-market selector with APY rates and risk dashboard (now includes current LTV, liquidation price, reserve factor, high-utilization & low-HF warnings, accrued positions, borrow capacity remaining, dual APY display)
- Liquidation UI for keepers (with live HF display for target borrower, close factor, max repayable via Max button, estimated seized collateral, clearer 5% incentive)
- Backend: indexer + keeper scripts (improved multi-market event decoding + JSON persistence + real block timestamps + market snapshot logging with APYs + multi-chain env support)
- Sepolia upgradeable deployment live
- MatrixFactory for multi-market deployments
- Multi-market frontend selector (MarketsView + LiquidationView)
- Chainlink Automation compatible liquidation keeper contract (MatrixLiquidationKeeper) — improved with close-factor awareness
- Expanded unit tests (health factor, utilization, partial repay, multi-user interest, collateral withdrawal, pause/unpause, partial close factor, zero-borrow interest, supply/borrow caps, getRates, full close factor, maxBorrow, availableLiquidity, getCloseFactor, estimateSeize, getMarketSnapshot, availableUnderCaps, getUserPosition, interest-adjusted positions, liquidation keeper, setReserveFactor, supply >= borrow invariant, full withdraw after interest, getCurrentLTV, getLiquidationPrice, liquidation price after interest, getAccruedUserPosition accuracy, precise seize, high RF accrued, LTV price sensitivity, getBorrowCapacity under multiple constraints, getRiskIndicators, getAnnualizedRates, risk indicator warnings, liquidation preserves supply >= borrow, annualized rates zero-case, no-position risk indicators)
- Additional RWA collateral addresses (SPYon, QQQon, METAon, TSLAon, AAPLon, etc.) in frontend config
- Multi-market config expanded with RWA placeholders for mainnet/BNB/Base (NVDAon, PAXG, SPYon, QQQon, AAPLon, NVDAB, TSLAB)
- Synced getAccruedUserPosition, getCurrentLTV, getLiquidationPrice, getBorrowCapacity, getRiskIndicators, getAnnualizedRates to MatrixMarketUpgradeable
- Frontend multi-market overview dashboard with live APYs/util per market
- Max buttons in MarketsView (caps/liquidity/HF/utilization-aware) and enhanced LiquidationView with accrued metrics + LTV/liqPrice
- getRiskIndicators view for consolidated HF/LTV/liqPrice/capacity/warning flags
- getAnnualizedRates view for simple annualized rate display

## In Progress
- Better event decoding in indexer (further improvements / persistence) — real timestamps + snapshot + APYs + multi-chain done
- More RWA collateral addresses (Ondo, xStocks, bStocks, PAXG, etc.) — expanded
- Full multi-market support (factory + per-collateral markets + frontend selector) — selector + overview + risk views done; more live markets pending deployment

## Next
- Subgraph or dedicated indexer for history
- Mainnet deployments (Ethereum, BNB, Base)
- Audit preparation (tests, formal specs, invariant checks) — more invariants and tests added (including accrued views, RF/price edge cases, borrow capacity, getRiskIndicators, exact seize, healthy liquidation revert, annualized rates, risk warnings, liquidation invariants)
- Register MatrixLiquidationKeeper as Chainlink Automation upkeep on testnet
- Deploy additional isolated markets via factory for major RWA collaterals

## Later
- Governance token + timelock
- Isolation mode / eMode-style efficiency for correlated assets
- Flash loans
- Full risk dashboard
