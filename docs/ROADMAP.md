# Onchain Matrix Roadmap — Path to Aave V3 / Morpho Parity

## Completed

- [x] Isolated lending markets with index-based interest accrual
- [x] Health factor checks, variable close factor (50% / 100% below 0.95 HF), configurable liquidation incentive
- [x] Supply / borrow caps + debt ceiling (isolation-style)
- [x] Utilization cap (95%)
- [x] Configurable reserve factor (owner-set, default 10%)
- [x] Two-slope interest rate model (kink)
- [x] Accrued user position views (pending interest simulated)
- [x] Risk indicators: HF, current LTV, liquidation price, borrow capacity, low-HF / high-util warnings, distance-to-liquidation
- [x] Market snapshot + annualized rates (simple + continuous compounding display)
- [x] Multi-market support in frontend (selector + overview)
- [x] Liquidation UI with close factor, seize estimate, accrued metrics, dynamic incentive display
- [x] Basic risk tests (MatrixMarketRisk.t.sol)
- [x] Comprehensive core test suite (supply/borrow/repay/withdraw/liquidate/caps/HF/debt ceiling)
- [x] Rate curve visualization in frontend (rates at 0/50/80/95% util) + getRatesAtUtilization
- [x] Debt ceiling remaining display + better risk dashboard
- [x] Indexer with multi-market / multi-chain snapshots
- [x] Upgradeable variants + factory
- [x] getDistanceToLiquidation view + frontend display (relative price buffer to HF=1)
- [x] Extra edge-case risk tests (rates-at-util, distance, debt ceiling)
- [x] Flash loans (Aave-style simple flashLoan with 9bps premium to protocol reserves)
- [x] Protocol reserves tracking (reserve factor + flash fees) + view
- [x] Debt ceiling enforcement in borrow
- [x] Flash loan + reserves + debt ceiling enforcement tests
- [x] Frontend ABI updated for flash loans and protocol reserves
- [x] Indexer now collects market snapshots to snapshots.json for historical charts (incl. continuous APYs)
- [x] Historical rate / utilization charts UI (SVG chart in MarketsView, ready for snapshots.json)
- [x] Additional edge-case tests (util cap, pause, caps, max liquidatable)
- [x] Audit-oriented edge-case tests (accrual + reserves, multi-user, util exact, distance accuracy, debt ceiling strict)
- [x] Dec 29 AM EST testing checklist created
- [x] **E-mode / correlated asset efficiency** (setEMode + getEffectiveLLTV, higher LLTV for correlated pairs; health/maxBorrow use it)
- [x] **Governance / timelock stub** (MatrixTimelock.sol: queue/execute with delay for parameter changes)
- [x] Historical charts wiring improved (frontend/public/snapshots.json sample + fetch support ready)
- [x] More audit tests (MatrixMarketEMode.t.sol)
- [x] Risk dashboard polish (e-mode status display)
- [x] Mainnet deployment readiness (ADDRESS_BOOK.md, DEPLOY.md updates, factory notes)
- [x] **Full MatrixMarketUpgradeable implementation** (index-based shares, all core actions, e-mode, reserve factor, flash, caps, risk views, close factor)
- [x] Fuzz tests (MatrixMarketFuzz.t.sol) for supply/borrow health, interest accrual, e-mode max borrow
- [x] Factory enhancements (deployMarketWithParams for RF/caps/debt ceiling)
- [x] Better historical sample data (snapshots.json)
- [x] Sepolia upgrade guidance
- [x] **Frontend e-mode / RF owner controls** (visible only to market owner; immediate setEMode / setReserveFactor)
- [x] Auto-fetch historical charts from /snapshots.json (enriched sample data)
- [x] Close factor display in position risk dashboard
- [x] Invariant / edge-case tests (MatrixMarketInvariants.t.sol: shares consistency, health, pause, e-mode toggle, severe close factor)
- [x] Factory market tracking (deployedMarkets array + views)
- [x] Timelock integration examples (docs/TIMELOCK-EXAMPLES.md)
- [x] Enhanced Sepolia upgrade / verification notes
- [x] **UUPS upgrade support** (MatrixMarketUpgradeable inherits UUPSUpgradeable + _authorizeUpgrade)
- [x] Flash loan safety improvements (balance checks for premium)
- [x] Protocol reserves withdrawal (withdrawReserves)
- [x] Factory e-mode deploy (deployMarketWithEMode) + market details view
- [x] New audit tests (MatrixMarketUUPS.t.sol: upgrade auth, flash premium, reserves, e-mode)
- [x] Frontend ABI extended for pause / incentive / reserves
- [x] Updated testing checklist and Sepolia upgrade docs for new flows
- [x] **Owner controls UI for pause and liquidation incentive** (MarketsView: status display, setPaused, setLiquidationIncentive; visible to owner)
- [x] Additional admin edge-case tests (MatrixMarketAdmin.t.sol: pause blocks actions, incentive bounds + seize impact, non-owner reverts, reserves withdraw after accrual)
- [x] **Owner controls for caps, debt ceiling, and reserves withdrawal** (MarketsView UI)
- [x] **MatrixFactory tests** (MatrixMarketFactory.t.sol: tracking, deployWithParams, deployWithEMode, ownership)
- [x] **Timelock convenience helpers** (queueSetReserveFactor, queueSetEMode, queueSetCaps, etc.) + tests (MatrixTimelock.t.sol)
- [x] Factory address placeholders in address book for future multi-market discovery
- [x] **Multi-market factory discovery in frontend** (MATRIX_FACTORY_ABI + dynamic list merge in MarketsView when factory address set)
- [x] **Frontend flash loan UI** (amount + receiver inputs; 9bps premium note)
- [x] **Extra audit tests** (MatrixMarketAuditExtra.t.sol: flash premium exact, e-mode on liquidation path, util cap exact, partial repay shares, pause blocks flash)
- [x] **DeployFactory.s.sol** + docs/FACTORY-DEPLOY.md for multi-market mainnet readiness and Sepolia testing
- [x] Risk dashboard polish (utilization headroom % to 95% cap)
- [x] **FlashLoanReceiver.sol** + DeployFlashReceiver.s.sol + tests for easy end-to-end flash loan testing on Sepolia
- [x] **docs/FLASH-LOAN-TESTING.md** guide
- [x] **docs/MAINNET-READINESS.md** checklist
- [x] **Dynamic market details (getSymbols + getMarketDetails views)** on MatrixMarketUpgradeable for loan/coll symbols, LLTVs, RF, e-mode status
- [x] **Frontend dynamic market naming & full MarketsView** (complete UI with selector, stats, position, actions, owner controls, flash, charts; uses getMarketDetails for pair display)
- [x] **MatrixMarketSymbols.t.sol** audit tests for symbols and details (incl. e-mode effect)
- [x] **Extra fuzz tests** (MatrixMarketFuzzExtra.t.sol: liquidation close factor, flash premium accrual, RF interest split, util cap enforcement)
- [x] **Risk dashboard polish** (distance-to-liquidation % and close factor % displayed in position card)
- [x] **DeployTimelock.s.sol** for governance / mainnet readiness
- [x] Historical chart status labeling improved (live vs demo)
- [x] **Liquidation UI in MarketsView** (borrower address + repay amount for testing close factor / seize on Sepolia)
- [x] **Rate curve samples display** (0/50/80/95% util APYs in MarketsView)
- [x] **Max buttons for actions** (fills based on position, capacity, liquidity)
- [x] **Liquidation edge-case tests** (MatrixMarketLiquidationEdge.t.sol: normal/severe close factor, seize accuracy, healthy revert, e-mode effect)
- [x] **Timelock cancel support** (owner can cancel queued proposals before execution)
- [x] **Audit readiness notes** (docs/AUDIT-NOTES.md: formal verification candidates, coverage summary)
- [x] **getAvailableToBorrow view** (min of HF capacity, available liquidity, util cap headroom, borrow cap, debt ceiling) for accurate max borrow
- [x] **Frontend wallet balances + constrained Max** (loan/coll balanceOf reads; Max uses balances and getAvailableToBorrow; position card shows available under all constraints)
- [x] **Admin event emissions** (CapsUpdated, DebtCeilingUpdated, PausedUpdated, LiquidationIncentiveUpdated) for better indexing/audit
- [x] **One-shot Sepolia test deploy** (DeploySepoliaTest.s.sol: mocks + upgradeable market + factory + flash receiver + timelock)
- [x] **docs/SEPOLIA-E2E.md** for Dec 29 testing window
- [x] **Audit test for available-to-borrow constraints** (MatrixMarketAvailable.t.sol)
- [x] **Full MatrixMarketUpgradeable core implementation** (index-based shares, continuous accrual, e-mode, RF, caps, debt ceiling, util cap, flash loans with exact premium pull, close factor, UUPS, all required views including getAvailableToBorrow / getRiskIndicators / getMarketDetails / getSymbols)
- [x] InterestRateModel default constructor for test compatibility
- [x] New audit tests (MatrixMarketCoreParity.t.sol: index consistency, e-mode+util interaction, flash exact, distance under e-mode, available-to-borrow min)
- [x] Frontend simulate HF preview after action (MarketsView)
- [x] Enriched historical snapshots.json sample
- [x] Updated MAINNET-READINESS.md and AUDIT-NOTES.md
- [x] **More audit tests** (MatrixMarketAuditMore.t.sol: multi-user interest distribution, share rounding, flash premium on small amounts, liquidation after e-mode, debt ceiling on available-to-borrow, partial repay improves HF)
- [x] **Indexer event ABI alignment** (matches MatrixMarketUpgradeable events for accurate historical data)
- [x] **Historical chart polish** (legend, continuous compounding note)
- [x] **Timelock ownership transfer helper** + nonce-based proposal IDs (avoids collisions)
- [x] **Frontend risk polish** (available-to-borrow under all constraints displayed in position card; Max button uses it for borrow)
- [x] **Final audit tests** (MatrixMarketAuditFinal.t.sol: exact util cap, multi-user share consistency after interest, flash balance+premium invariant, e-mode disable while unhealthy, pause blocks liquidate, debt ceiling exact)
- [x] **Factory deployMarketFull** (one-shot RF + caps + debt ceiling + e-mode)
- [x] **Historical chart 95% util cap reference line**
- [x] **Risk dashboard color-coded HF and util warnings**
- [x] **docs/DEPLOY-CHECKS.md** mainnet readiness checklist

## In Progress / Next

- [ ] Full audit readiness (more edge-case tests, invariants, formal verification notes)
- [ ] More RWA markets on mainnets (deploy via factory)
- [ ] Live historical charts serving (host snapshots.json or indexer endpoint — frontend now auto-fetches and labels status)
- [ ] Actual mainnet deploys + address book population
- [ ] Full Timelock integration with market admin functions (transfer ownership + queue examples — helpers + docs + deploy script added; ownership helper now present)
- [ ] Frontend flash loan UI polish (receiver contract examples — now documented + deployable)
- [x] Interest accrual preview / simulate HF after action in frontend (basic preview added)

## Testing Window

**Dec 29 morning EST** — User available for end-to-end testing on Sepolia.
See `docs/TESTING-DEC29.md` and `docs/SEPOLIA-E2E.md` for the checklist and one-shot deploy.
**Note**: To use the new implementation, deploy a new MatrixMarketUpgradeable and upgrade the Sepolia market proxy (`0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804`) from the owner, or use DeploySepoliaTest.s.sol for a fresh stack. Frontend will reflect new views, Owner Controls (incl. pause/incentive/caps/ceiling/reserves), flash loan UI, distance/close factor, liquidation UI, rate curve, Max buttons (now constraint-aware + balances + available-to-borrow), color-coded risk indicators, and charts (with 95% util cap line) after Vercel redeploy. Deploy factory via DeployFactory.s.sol or the one-shot script and update address book for dynamic multi-market list. Deploy FlashLoanReceiver via DeployFlashReceiver.s.sol (or one-shot) and use its address in the flash UI. Deploy MatrixTimelock via DeployTimelock.s.sol for delayed governance testing (now with cancel and ownership transfer helper).

## Preferred Focus Areas (per run)

Multi-market factory, configurable reserve factor, e-mode, historical charts, audit tests, governance stubs, mainnet readiness, risk dashboard polish.

Last updated: 2026-12-30 (audit final tests + factory full deploy + chart util-cap line + risk color polish + deploy checks)
