# Timelock Frontend Helper Notes

For delayed admin actions (mainnet readiness / governance stub).

## Usage after deploy
1. Deploy MatrixTimelock via `contracts/script/DeployTimelock.s.sol` (or one-shot).
2. Transfer market ownership to the Timelock address (`market.transferOwnership(timelock)`).
3. Update `frontend/config/addresses.ts` with the timelock address (add field if needed).
4. From the owner of the Timelock, queue changes using helpers:
   - `queueSetReserveFactor(market, rf)`
   - `queueSetEMode(market, lltv)`
   - `queueSetCaps(...)`
   - `queueTransferOwnership(...)` etc.
5. After delay, anyone can `execute(id)`.

## Frontend integration (current)
- Owner Controls in MarketsView still call directly (useful while owner is EOA on Sepolia).
- For Timelock-owned markets, the same calldata can be queued via the helpers above.
- Future: add a "Queue via Timelock" panel that encodes and submits queue calls once address is set.

See `contracts/src/MatrixTimelock.sol` and `docs/TIMELOCK-EXAMPLES.md`.
