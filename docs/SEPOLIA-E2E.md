# Sepolia End-to-End Testing Guide (Dec 29 AM EST)

This guide prepares the environment for the user testing window.

## Quick Start with DeploySepoliaTest.s.sol

1. Set environment:
   ```bash
   export PRIVATE_KEY=0x...
   export SEPOLIA_RPC=https://sepolia.infura.io/v3/YOUR_KEY
   ```

2. Deploy full stack:
   ```bash
   cd contracts
   forge script script/DeploySepoliaTest.s.sol --rpc-url $SEPOLIA_RPC --broadcast --verify
   ```

3. Note the logged addresses (Market Proxy, Factory, Flash Receiver, Timelock, Loan/Coll tokens).

4. Update `frontend/config/addresses.ts` with the new Market Proxy and Factory for chain 11155111.

5. Redeploy frontend on Vercel so the UI picks up the new market and factory discovery.

## Testing Flows with New Features

- **Max button**: Now uses your actual token balance for supply/supplyCollateral and `getAvailableToBorrow` (min of HF, liquidity, util cap, caps, debt ceiling) for borrow. Position card shows both HF max and constrained available.
- **Position card**: Shows Available to Borrow (all constraints), your loan/coll balances, distance-to-liq, close factor.
- **Owner controls**: Set e-mode, RF, pause, incentive, caps, ceiling, withdraw reserves. New events emitted for auditability.
- **Flash loans**: Paste the deployed FlashLoanReceiver address into the UI.
- **Liquidation**: Use the dedicated UI after making a position unhealthy (drop oracle price or over-borrow).
- **Historical charts**: Auto-loads `/snapshots.json` (demo data labeled as such; now with legend and continuous compounding note). Indexer events aligned for live data.
- **Multi-market**: After factory deploy, new markets appear in the selector.
- **Timelock**: Deploy via DeployTimelock.s.sol; helpers now include queueTransferOwnership. Use for delayed parameter changes during testing.

## Upgrade Existing Market (optional)

If keeping the existing proxy `0xc0A714...`, deploy a new implementation of the updated MatrixMarketUpgradeable and call `upgradeToAndCall` from the owner. See `docs/SEPOLIA-UPGRADE.md`.

## Verification

After deploy, verify contracts on Etherscan (Sepolia) using the `--verify` flag or manually.

All changes are ready for end-to-end wallet testing on Sepolia.
