# Flash Loan Receiver Validation

For safer testing and production-like UX on Sepolia (and later mainnets).

## Contract Requirement

Receiver must implement:

```solidity
function onFlashLoan(address initiator, uint256 amount, uint256 premium, bytes calldata data) external;
```

And approve the market for `amount + premium` before or during the callback.

## Frontend Checks (MarketsView)

- Address format validation (`isAddress`)
- Available liquidity check (amount ≤ availableLiquidity)
- Live premium and total repay preview (9 bps)
- Disable button when checks fail
- Clear note that receiver must implement `onFlashLoan` and approve the market

Optional future enhancement: eth_call simulation of the callback or code-size / selector check before submit.

## Testing

Use the deployed FlashLoanReceiver (see DeployFlashReceiver.s.sol) and approve it for the repay amount. See also docs/SEPOLIA-E2E-CHECKLIST.md.

Last updated: 2026-12-30
