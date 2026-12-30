# Mainnet Deployment Readiness

This document outlines the steps and checks for deploying Onchain Matrix to mainnet (Ethereum, Base, BNB Chain) with Aave V3 / Morpho-like parity features.

## Pre-Deploy Checklist

1. **Address Book**
   - Update `frontend/config/addresses.ts` with real token addresses, Chainlink feeds, and post-deploy contract addresses.
   - For RWA collateral (e.g. tokenized equities): use lower LLTV (60-70%) and enable isolation mode via factory.

2. **Parameters**
   - Reserve Factor: typically 10% (0.1e18).
   - Liquidation Incentive: 5% (1.05e18).
   - Supply/Borrow Caps: set based on risk assessment.
   - Debt Ceiling: for isolation markets.
   - E-Mode Categories: configure for correlated assets (e.g. ETH/LST at 92-95% LLTV).

3. **Oracle**
   - Use Chainlink feeds. Consider DualOracle for critical pairs.
   - Verify price freshness and heartbeats.

## Deployment Steps

1. Deploy MatrixMarketUpgradeable implementation.
2. Deploy MatrixFactory with implementation and owner (multi-sig or timelock).
3. Deploy markets via `deployMarketFull` with full params.
4. Deploy MatrixTimelock (or use OZ TimelockController for production).
5. Transfer ownership of factory and markets to Timelock / multi-sig.
6. Run `VerifyDeployment.s.sol` to confirm all parameters, isolation count, indexes, etc.
7. Run `TransferOwnershipToTimelock.s.sol` if not already done.
8. Update frontend address book and markets.ts.
9. Start indexer with `FRONTEND_SNAPSHOTS=1` for live charts.

## Post-Deploy Verification

- Ownership is timelock or multi-sig.
- LLTV, RF, caps, isolationMode correct.
- Health factor calculations match expected.
- Flash loan premium routes to reserves.
- E-mode categories active and user opt-in health-checked.
- Factory `getAllMarketsRiskOverview` and `getIsolationMarketCount` return expected data.
- Sepolia e2e flows (supply/borrow/liquidate/flash/e-mode/isolation) pass before mainnet.

## Risk Notes

- Isolation mode + debt ceiling for new/RWA collateral.
- Soft 95% utilization cap on available borrow.
- Close factor 50% on liquidations.
- All changes via timelock delay for governance.

Educational scaffold — not audited. Perform full security review before mainnet.
