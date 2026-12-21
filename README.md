# Onchain Matrix Credit Platform

Production-ready educational scaffold with:

- **OpenZeppelin** safety (Ownable, ReentrancyGuard, SafeERC20)
- **Health-factor checks** on collateral withdrawal
- **Chainlink oracle adapter**
- **ERC4626 vault** for passive lenders
- **Foundry deploy script** + multi-chain address book
- **ConnectKit + Wagmi** frontend (Ethereum, BNB, Base, Robinhood Chain)
- **Solana wallet adapter**
- **Full Foundry test suite**

## Supported Chains

| Chain            | ID   | Loan Token (example) | Collateral (example) | Chainlink Feed          |
|------------------|------|----------------------|----------------------|-------------------------|
| Ethereum         | 1    | USDC                 | WETH                 | ETH/USD                 |
| BNB Chain        | 56   | USDC                 | ETH                  | ETH/USD                 |
| Base             | 8453 | USDC                 | WETH                 | ETH/USD                 |
| Robinhood Chain  | 4663 | TBD                  | TBD                  | TBD                     |
| Solana           | —    | Wallet adapter only  | —                    | —                       |

## Quick Start — Frontend

```bash
cd frontend
npm install
npm run dev
```

## Quick Start — Contracts

```bash
cd contracts
forge install foundry-rs/forge-std OpenZeppelin/openzeppelin-contracts smartcontractkit/chainlink-brownie-contracts --no-commit
forge test
```

## Deploy

1. Set `PRIVATE_KEY` in your environment.
2. Edit `script/Deploy.s.sol` with the correct token / feed addresses for the target chain.
3. Run:

```bash
forge script script/Deploy.s.sol --rpc-url $RPC_URL --broadcast --verify
```

After deployment, update the `market` and `vault` fields in `frontend/config/addresses.ts`.

## Key Improvements

- Collateral withdrawal now enforces a health-factor check
- ChainlinkOracle scales feeds to 1e18
- Ownable + ReentrancyGuard + SafeERC20
- Multi-chain address book with real token and feed addresses
- Deploy script for IRM + Oracle + Market + Vault

**Not audited.** For educational and development use only.
