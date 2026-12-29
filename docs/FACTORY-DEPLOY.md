# Multi-Market Factory Deployment & Discovery

For Dec 29 testing and mainnet readiness.

## Deploy Factory on Sepolia

```bash
cd contracts
export PRIVATE_KEY=0x...
export RPC_URL=https://sepolia.infura.io/v3/...
forge script script/DeployFactory.s.sol --rpc-url $RPC_URL --broadcast
```

Note the logged Factory address. Update `frontend/config/addresses.ts` Sepolia `factory` field.

## Deploy Additional Markets

From owner (or via Timelock later):

- `factory.deployMarket(loan, coll, oracle, irm, lltv)`
- `factory.deployMarketWithParams(..., reserveFactor, supplyCap, borrowCap, debtCeiling)`
- `factory.deployMarketWithEMode(..., eModeLLTV)` for correlated assets (higher LLTV)

After deploy, frontend will auto-discover via `factory.getDeployedMarkets()` once the factory address is set (see MarketsView). Static markets in `markets.ts` remain as fallback.

## Frontend

- Factory ABI added to `contracts.ts`.
- MarketsView ready to merge dynamic list when factory != 0.
- Owner Controls and flash loan UI available after Vercel redeploy.

## Address Book

Update `docs/ADDRESS_BOOK.md` and `frontend/config/addresses.ts` after deploy.
