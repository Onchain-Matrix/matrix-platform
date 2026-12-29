# Sepolia Upgrade Notes (Dec 29 Testing Window)

Current live market proxy: `0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804`
Owner: `0x06174575CAa02D508Ce45b194bD868C3b434BeFA`

## Steps to upgrade to latest MatrixMarketUpgradeable (with UUPS)

1. Deploy new implementation (now inherits UUPSUpgradeable):
   ```bash
   forge create contracts/src/MatrixMarketUpgradeable.sol:MatrixMarketUpgradeable --rpc-url $SEPOLIA_RPC --private-key $PRIVATE_KEY
   ```
2. From owner, call `upgradeToAndCall` on the proxy with the new implementation address and empty data:
   ```bash
   cast send $PROXY "upgradeToAndCall(address,bytes)" $NEW_IMPL 0x --private-key $OWNER_KEY --rpc-url $SEPOLIA_RPC
   ```
   - `_authorizeUpgrade` is protected by onlyOwner.
   - Verify post-upgrade: `cast call $PROXY "owner()(address)"` and `cast call $PROXY "getEffectiveLLTV()(uint256)"`.
   - Also verify `paused()` and `liquidationIncentive()`.

3. After upgrade:
   - Call `setEMode(0.90e18)` (or desired) from owner if testing correlated efficiency. Use the new frontend Owner Controls panel.
   - Call `setReserveFactor(0.1e18)` to confirm configurability.
   - Call `setPaused(true/false)` and `setLiquidationIncentive` as needed.
   - Verify `getEffectiveLLTV()`, `healthFactor`, `getDistanceToLiquidation`, `getCloseFactor` via frontend or cast.
   - Check historical charts load from `/snapshots.json` after Vercel redeploy.
   - Protocol reserves can now be withdrawn by owner via `withdrawReserves`.

## Frontend
- Redeploy on Vercel after any ABI or component changes (Owner Controls for pause / incentive, close factor, auto-fetch charts).
- Historical charts auto-load from `/snapshots.json` (enriched sample data included).

## Testing checklist reminder
See `docs/TESTING-DEC29.md`. Key new flows:
- Owner: use UI to set e-mode LLTV and observe max borrow / HF increase.
- Close factor displays 50% or 100% based on HF.
- E-mode higher LLTV increases max borrow / health buffer.
- Flash loan premium accrues to protocolReserves (with balance check).
- Distance-to-liquidation updates with oracle price.
- Pause market and verify actions revert.
- Withdraw protocol reserves.

## Timelock example (optional for testing)
Deploy MatrixTimelock, transfer market ownership to it, then queue parameter changes:
```bash
# After ownership transfer
cast send $TIMELOCK "queue(address,bytes)" $MARKET $(cast calldata "setEMode(uint256)" 0.90e18) --private-key $OWNER_KEY
# After delay
cast send $TIMELOCK "execute(bytes32)" $PROPOSAL_ID
```

## Factory
Use `deployMarketWithEMode` to create new correlated markets with higher LLTV immediately.
