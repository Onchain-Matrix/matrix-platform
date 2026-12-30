# Multi-Market Testing on Sepolia

The one-shot `DeploySepoliaTest.s.sol` deploys:

- Primary market proxy (direct)
- Factory with implementation
- Second market via `factory.deployMarketFull` with e-mode (base 75% LLTV, e-mode 90%, RF 12%)
- FlashLoanReceiver
- MatrixTimelock (1 hour delay for testing)
- Mock tokens: sUSDC (loan), sRWA, sRWA2 (collaterals)

## Steps for end-to-end multi-market testing

1. Run the script (requires PRIVATE_KEY and SEPOLIA_RPC):
   ```
   cd contracts
   forge script script/DeploySepoliaTest.s.sol --rpc-url $SEPOLIA_RPC --broadcast --verify
   ```
2. Note the logged addresses (Factory, Market, Market2, Timelock, Flash Receiver, tokens).
3. Update `frontend/config/addresses.ts` for chain 11155111:
   - Set `factory` to the deployed factory address
   - Optionally set `timelock`
   - Keep or update `market` to the primary proxy
4. Redeploy frontend (Vercel or local). MarketsView will:
   - Dynamically discover both markets via `getDeployedMarkets`
   - Fetch symbols (sUSDC / sRWA, sUSDC / sRWA2)
   - Show e-mode indicator on the second market
   - Enable Timelock queue helpers if address is set
5. Test flows:
   - Switch markets in the selector
   - Supply / borrow / collateral on each (note higher capacity on e-mode market)
   - Observe color-coded HF, risk warning banner, live rate curve
   - Flash loan to the receiver (approve market for amount + premium)
   - Queue a parameter change via Timelock and execute after delay

See also `docs/SEPOLIA-E2E.md` and `docs/FACTORY-DEPLOY.md`.

Last updated: 2026-12-30
