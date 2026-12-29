# Dec 29 AM EST Testing Checklist

User available for end-to-end testing on Sepolia.

## Prerequisites
- Wallet with Sepolia ETH for gas
- Sepolia USDC (or mock) for supply/borrow
- Connected to Sepolia network
- Frontend redeployed if needed (Vercel)

## Live addresses (Sepolia)
- Market Proxy: `0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804`
- Vault Proxy: `0x9873a23F57f7bAdA8Db239e51Ae29d1Fe0c33515`
- Owner: `0x06174575CAa02D508Ce45b194bD868C3b434BeFA`

## Flows to test
1. **Connect wallet** and switch to Sepolia
2. **Supply** USDC/USDT into the market (approve + supply)
3. **Withdraw** some of the supplied amount
4. **Deposit collateral** (RWA or mock)
5. **Borrow** against collateral
6. **Check health factor** and position metrics (incl. distance-to-liquidation, current LTV)
7. **Repay** part or all of the debt
8. **Vault deposit** (ERC-4626) and **redeem**
9. **Liquidation** (if a position is made unhealthy) — observe close factor (50%/100%)
10. **History** tab shows events
11. **E-mode** (owner): after upgrade, set higher LLTV and verify max borrow increases
12. **Risk dashboard**: low-HF / high-util warnings, protocol reserves, reserve factor display
13. **Historical charts**: utilization / APY over time (sample data)

## Notes
- Frontend changes need a Vercel redeploy to appear
- Contract upgrades require a new implementation + upgrade tx from owner (see docs/SEPOLIA-UPGRADE.md)
- Caps, reserve factor, debt ceiling, and e-mode are owner-configurable
- Flash loans: 9 bps premium to reserves
