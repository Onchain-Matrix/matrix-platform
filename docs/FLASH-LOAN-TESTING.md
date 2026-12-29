# Flash Loan Testing Guide (Sepolia)

For the Dec 29 testing window. Makes the flash loan flow end-to-end testable.

## 1. Deploy the test receiver

```bash
cd contracts
forge script script/DeployFlashReceiver.s.sol --rpc-url $SEPOLIA_RPC --private-key $PRIVATE_KEY --broadcast
```

Note the deployed address.

## 2. Fund the receiver (optional but recommended)

If your flash loan strategy is not profitable enough to cover the 9 bps premium, fund the receiver with a small amount of loan tokens:

```bash
# Example with cast (replace addresses)
cast send $LOAN_TOKEN "approve(address,uint256)" $RECEIVER 1000000000000000000 --private-key $KEY
cast send $RECEIVER "fund(uint256)" 1000000000000000000 --private-key $KEY
```

## 3. Use in frontend

1. Connect wallet on Sepolia.
2. Go to Isolated Markets.
3. In the Flash Loan card, paste the receiver address and an amount (e.g. 100).
4. Click Flash.
5. Confirm the transaction.
6. Check that `protocolReserves` increased by the premium (visible in risk dashboard after upgrade).

## Notes
- Premium is 9 bps (0.09%).
- The market checks that the balance increased by at least the premium after the callback.
- The receiver must implement `onFlashLoan(address,uint256,uint256,bytes)` and approve the repayment.
- See `contracts/src/FlashLoanReceiver.sol` for the reference implementation.
- After testing, the reserves can be withdrawn by the owner via Owner Controls.
