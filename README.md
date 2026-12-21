# Onchain Matrix Credit Platform — Full Scaffold

Complete educational starter with:

- **ConnectKit + Wagmi** multi-chain frontend
- **Solana wallet adapter** (Phantom / Solflare)
- **ERC4626 vault** (`MatrixVault`) for passive lenders
- **Improved approval flow** in the UI
- **Full Foundry test suite**

## Supported Chains
| Chain | ID | Notes |
|-------|----|-------|
| Ethereum | 1 | Native |
| BNB Chain | 56 | Native |
| Base | 8453 | Native |
| Robinhood Chain (hood) | 4663 | Custom chain definition |
| Solana | — | Wallet adapter only (lending is EVM) |

## Quick Start — Frontend

```bash
cd frontend
npm install
npm run dev
```

## Quick Start — Contracts (Foundry)

```bash
cd contracts
forge install foundry-rs/forge-std OpenZeppelin/openzeppelin-contracts --no-commit
forge test
```

## Key Additions
- `MatrixVault.sol` — ERC4626 wrapper that supplies into the market
- Approval checks + Approve button before supply/repay/collateral actions
- Solana multi-button in the header
- Foundry tests covering supply/borrow, interest accrual, liquidation, and limit checks

## Next Steps for Production
- Replace placeholder token and market addresses
- Add proper health-factor checks on collateral withdrawal
- Full OpenZeppelin usage + audit
- Real oracle (Chainlink) adapters
- Deploy scripts and multi-chain address book

Educational scaffold only — not audited.
