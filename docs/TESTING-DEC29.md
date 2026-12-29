# Dec 29 AM EST Testing Checklist

User available for end-to-end testing on Sepolia.

## Prerequisites
- Wallet with Sepolia ETH for gas
- Sepolia USDC (or mock) for supply/borrow
- Connected to Sepolia network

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
6. **Check health factor** and position metrics
7. **Repay** part or all of the debt
8. **Vault deposit** (ERC-4626) and **redeem**
9. **Liquidation** (if a position is made unhealthy)
10. **History** tab shows events

## Notes
- Frontend changes need a Vercel redeploy to appear
- Contract upgrades require a new implementation + upgrade tx from owner
- Caps, reserve factor, and debt ceiling are owner-configurable
