# Onchain Matrix — Deployment

## Prerequisites
- Foundry installed
- Private key with gas on target chain
- Real token and oracle addresses (see frontend/config/addresses.ts and assets.ts)

## Deploy single market (any EVM)
```bash
cd contracts
forge script script/Deploy.s.sol --rpc-url $RPC --private-key $PRIVATE_KEY --broadcast --verify
```

## Deploy upgradeable via factory (recommended for multi-market)
1. Deploy MatrixMarketUpgradeable implementation.
2. Deploy MatrixFactory with implementation + owner.
3. Call factory.deployMarket(...) for each collateral.
4. Deploy MatrixVault if needed.

## After deployment
1. Copy logged addresses.
2. Update `frontend/config/addresses.ts` and `frontend/config/markets.ts`.
3. Redeploy frontend (Vercel).
4. For governance: deploy MatrixTimelock, transfer market ownership to it.

## Supported chains
- Ethereum (1), BNB Chain (56), Base (8453), Sepolia (11155111), BNB Testnet (97)

See docs/ADDRESS_BOOK.md for current addresses.
