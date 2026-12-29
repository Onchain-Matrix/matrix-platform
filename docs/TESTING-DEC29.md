# Dec 29 AM EST Testing Checklist

User available for end-to-end testing on Sepolia.

## Prerequisites
- Wallet with Sepolia ETH for gas
- Sepolia USDC (or mock) for supply/borrow
- Connected to Sepolia network
- Frontend redeployed if needed (Vercel) — Owner Controls, flash loan UI (with premium preview + address validation), util headroom, distance-to-liquidation, close factor, liquidation UI, rate curve samples, Max buttons, Simulate HF preview, and dynamic factory market selector now available

## Live addresses (Sepolia)
- Market Proxy: `0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804`
- Vault Proxy: `0x9873a23F57f7bAdA8Db239e51Ae29d1Fe0c33515`
- Owner: `0x06174575CAa02D508Ce45b194bD868C3b434BeFA`
- Factory: Deploy via `contracts/script/DeployFactory.s.sol` or fixed one-shot `DeploySepoliaTest.s.sol` then update addresses.ts factory field for dynamic discovery
- Flash Receiver: Deploy via `contracts/script/DeployFlashReceiver.s.sol` (see docs/FLASH-LOAN-TESTING.md)
- Timelock: Deploy via `contracts/script/DeployTimelock.s.sol` then transfer market ownership for delayed changes (see docs/TIMELOCK-FRONTEND.md)

## Flows to test
1. **Connect wallet** and switch to Sepolia
2. **Supply** USDC/USDT into the market (approve + supply) — use Max button if available
3. **Withdraw** some of the supplied amount
4. **Deposit collateral** (RWA or mock)
5. **Borrow** against collateral — Max fills based on health/capacity
6. **Check health factor** and position metrics (incl. distance-to-liquidation %, close factor %, current LTV, util headroom)
7. **Repay** part or all of the debt
8. **Vault deposit** (ERC-4626) and **redeem**
9. **Liquidation** (if a position is made unhealthy) — use Liquidate UI with borrower address + repay amount; observe close factor (50%/100%) and seize
10. **History** tab shows events
11. **E-mode** (owner): after upgrade, set higher LLTV and verify max borrow increases
12. **Risk dashboard**: low-HF / high-util warnings, protocol reserves, reserve factor display, status (Active/PAUSED), liq incentive, util headroom, distance-to-liq, close factor
13. **Historical charts**: utilization / APY over time (sample data with range selector 24h/7d/All; status label shows live vs demo)
14. **Rate curve samples**: verify rates at 0/50/80/95% util display correctly
15. **Pause** (owner): use Owner Controls checkbox + Set Pause; verify supply/borrow/etc revert; then unpause
16. **Liquidation incentive** (owner): use Owner Controls to set % and observe seize estimates change
17. **Reserves withdrawal** (owner): withdrawReserves after some interest/flash activity
18. **Caps / Debt ceiling** (owner): set via Owner Controls and verify enforcement
19. **UUPS upgrade**: deploy new impl and upgradeToAndCall from owner; verify state preserved
20. **Flash loan**: deploy FlashLoanReceiver (see docs/FLASH-LOAN-TESTING.md), use its address in the UI with a small amount; confirm premium preview matches 9 bps and protocolReserves increase by that amount
21. **Factory multi-market**: deploy factory, update address in addresses.ts, observe dynamic list in selector (after Vercel redeploy); MarketsView reads getDeployedMarkets
22. **Dynamic market details**: new markets show real loan/coll symbols via getMarketDetails (after upgrade)
23. **Full MarketsView**: verify stats, position HF/LTV/distance/close factor, actions + Max, liquidation UI, rate curve, owner controls, flash (with validation), and historical chart all render and function
24. **Timelock**: deploy via DeployTimelock.s.sol, transfer ownership, queue a parameter change, wait delay, execute (helpers available)

## Notes
- **Important**: MatrixMarketUpgradeable.sol is now a full implementation (previously a placeholder). Deploy a fresh proxy via DeploySepoliaTest.s.sol or upgrade the existing Sepolia proxy from the owner to pick up the new logic.

- Frontend changes need a Vercel redeploy to appear (Owner Controls, flash loan UI with premium preview, util headroom, dynamic markets, distance/close factor, liquidation UI, rate curve, Max buttons)
- Contract upgrades require a new implementation + upgrade tx from owner (see docs/SEPOLIA-UPGRADE.md)
- Caps, reserve factor, debt ceiling, e-mode, pause, and liquidation incentive are owner-configurable via UI or direct calls
- Flash loans: 9 bps premium to reserves (with balance safety check); deployable test receiver ready; UI now shows live premium preview and validates receiver address
- Factory now supports deployMarketFull / WithEMode for correlated assets; tests cover tracking + extra audit cases including flash
- Timelock helpers simplify queuing common admin actions; deploy script ready; see docs/TIMELOCK-FRONTEND.md
- New tests: MatrixMarketFactory.t.sol, MatrixTimelock.t.sol, MatrixMarketAuditExtra.t.sol, MatrixMarketFlashReceiver.t.sol, MatrixMarketFuzzExtra.t.sol, MatrixMarketLiquidationEdge.t.sol, MatrixMarketAuditFlash.t.sol
- See docs/FACTORY-DEPLOY.md and docs/FLASH-LOAN-TESTING.md for deployment steps
- See docs/MAINNET-READINESS.md for production checklist
