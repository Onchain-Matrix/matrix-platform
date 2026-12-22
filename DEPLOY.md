# Onchain Matrix — Deployment

## Prerequisites
- Foundry installed
- Private key with gas on target chain
- Real token and oracle addresses (already in `frontend/config/addresses.ts`)

## Deploy (Ethereum example)

```bash
cd contracts
forge script script/Deploy.s.sol \
  --rpc-url https://eth.llamarpc.com \
  --private-key $PRIVATE_KEY \
  --broadcast \
  --verify
```

## After deployment
1. Copy the logged Market and Vault addresses
2. Update `frontend/config/addresses.ts`:
   - Set `market` and `vault` for the chain
3. Redeploy frontend on Vercel

## Supported chains
- Ethereum (1) — USDC / WETH / ETH-USD
- BNB Chain (56) — USDC / ETH / ETH-USD
- Base (8453) — USDC / WETH / ETH-USD

Robinhood Chain (4663) requires real token and feed addresses before use.
