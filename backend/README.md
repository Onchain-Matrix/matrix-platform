# Onchain Matrix Backend

Simple off-chain tools that support the live contracts.

## Indexer

Polls recent market events (Supply, Borrow, Repay, Liquidate) on Sepolia.

```bash
cd backend
npx ts-node indexer.ts
```

In production, replace this with The Graph or a dedicated indexer so the frontend can query history without scanning logs.

## Keeper

Checks borrower health factors and liquidates any position below 1.0.

```bash
PRIVATE_KEY=0x... npx ts-node keeper.ts
```

Populate the `borrowers` array from the indexer output. Later this can be replaced by Chainlink Automation.

## Notes

- Both scripts currently target the Sepolia upgradeable Market Proxy.
- Update the address and RPC if you add more chains.
- The frontend still reads balances directly from the contracts. The indexer is optional until volume grows.
