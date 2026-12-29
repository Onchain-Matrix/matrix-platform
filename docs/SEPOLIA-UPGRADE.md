# Sepolia Upgrade Notes (Dec 29 Testing Window)

Current live market proxy: `0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804`
Owner: `0x06174575CAa02D508Ce45b194bD868C3b434BeFA`

## Steps to upgrade to latest MatrixMarketUpgradeable

1. Deploy new implementation:
   ```bash
   forge create contracts/src/MatrixMarketUpgradeable.sol:MatrixMarketUpgradeable --rpc-url $SEPOLIA_RPC --private-key $PRIVATE_KEY
   ```
2. From owner, call `upgradeToAndCall` (or equivalent) on the proxy with the new implementation address.
   - If using UUPS, ensure the new impl has the upgrade function; current impl is basic Ownable for testing.
   - For immediate testing, you can also deploy a fresh proxy via MatrixFactory or DeployUpgradeable.s.sol.

3. After upgrade:
   - Call `setEMode(0.90e18)` (or desired) from owner if testing correlated efficiency.
   - Call `setReserveFactor(0.1e18)` to confirm configurability.
   - Verify `getEffectiveLLTV()`, `healthFactor`, `getDistanceToLiquidation` via frontend or cast.

## Frontend
- Redeploy on Vercel after any ABI or component changes.
- Historical charts load from `/snapshots.json` (sample data included).

## Testing checklist reminder
See `docs/TESTING-DEC29.md`. Key new flows:
- E-mode higher LLTV increases max borrow / health buffer.
- Flash loan premium accrues to protocolReserves.
- Distance-to-liquidation updates with oracle price.
