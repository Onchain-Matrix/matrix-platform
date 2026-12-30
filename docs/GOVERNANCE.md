# Governance & Timelock Ownership Transfer

## Overview
Matrix markets and factory use Ownable for parameter changes (RF, caps, e-mode, pause, upgrades). For mainnet readiness and Aave-like governance, transfer ownership to MatrixTimelock after verification.

## Steps (Sepolia e2e or mainnet)
1. Deploy via DeploySepoliaTest.s.sol (includes timelock with short delay for testing).
2. Run VerifyDeployment.s.sol to confirm LLTV, RF, caps, indexes, ownership.
3. Set env: MARKET, FACTORY, TIMELOCK addresses from deploy logs.
4. Run TransferOwnershipToTimelock.s.sol --broadcast.
5. Confirm new owner is timelock via view calls.
6. Queue parameter changes via MatrixTimelock.queue* helpers (see MatrixTimelock.sol).
7. After delay, execute.

## E-Mode categories
- After ownership transfer, queue setEModeCategory(id, lltv, label) for correlated asset efficiency (Aave-style).
- Users call setUserEMode(id) directly (no owner required; health-checked on switch).
- Categories enable higher LLTV for ETH/LST or stable pairs without global e-mode.

## Multi-sig transition
- Deploy a multi-sig (e.g. Safe) as the timelock proposer/executor.
- Or transfer timelock ownership to multi-sig post-setup.
- Document final addresses in frontend/config/addresses.ts.

## Testing notes
- For Dec 29+ Sepolia window: use 1h delay set in DeploySepoliaTest.
- Test queue + execute flow for setReserveFactor, setEMode, or setEModeCategory before full mainnet.
- Educational scaffold — not audited for production governance.

See also DEPLOY.md and docs/ROADMAP.md.
