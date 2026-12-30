# Sepolia End-to-End Testing Checklist

**Target window:** Dec 29 morning EST (user testing availability).

Use this after deploying the multi-market stack via `DeploySepoliaTest.s.sol` and updating `frontend/config/addresses.ts`.

## Pre-flight

- [ ] Run `forge script script/DeploySepoliaTest.s.sol --rpc-url $SEPOLIA_RPC --broadcast --verify`
- [ ] Record Factory, Market (primary), Market2 (e-mode), Timelock, FlashReceiver, mock tokens
- [ ] Update `addresses.ts` (chain 11155111): set `factory` and optionally `timelock`
- [ ] Redeploy frontend (Vercel or local `npm run dev`)
- [ ] Confirm MarketsView discovers both markets with symbols (sUSDC / sRWA, sUSDC / sRWA2) and e-mode indicator
- [ ] Confirm factory batch view (`getAllMarketsFullInfo`) returns consistent data (optional on-chain check)

## Core flows (both markets)

- [ ] Supply loan token (use faucet if needed)
- [ ] Supply collateral
- [ ] Borrow up to max (note higher capacity on e-mode market)
- [ ] Observe color-coded HF (green/yellow/red), util color, risk warning banner, distance-to-liq, **close factor**
- [ ] Simulate additional borrow — projected HF updates
- [ ] Max button uses position amounts (supply/borrow/collateral)
- [ ] Repay, withdraw, withdraw collateral
- [ ] Switch markets in selector — data refreshes

## Advanced

- [ ] Flash loan to FlashLoanReceiver (approve market for amount + premium; check total repay preview)
- [ ] Liquidation (drop price via mock oracle if testing severe close factor)
- [ ] Timelock queue (if address set): queueSetReserveFactor / queueSetEMode / queueSetPaused, wait delay, execute
- [ ] Rate curve samples show live getRatesAtUtilization values
- [ ] Historical chart: range selector (24h/7d/All), points toggle, sample or live data from /snapshots.json

## Risk / audit observations

- [ ] Utilization approaches 95% cap — borrow reverts
- [ ] Debt ceiling binds even under e-mode
- [ ] Protocol reserves increase from interest (RF) and flash premiums
- [ ] Health factor never allows unhealthy borrow
- [ ] Close factor switches to 100% when HF < 0.95

## Post-test

- [ ] Note any UI friction or missing views for the roadmap
- [ ] If live charts desired: run backend/indexer.ts with FRONTEND_SNAPSHOTS=1 and redeploy
- [ ] Review docs/MAINNET-READINESS-STUB.md for next steps after successful testing

See also `docs/MULTI-MARKET-SEPOLIA.md` and `docs/FLASH-LOAN-TESTING.md`.

Last updated: 2026-12-30 (added close factor observation, factory batch note, mainnet stub reference)
