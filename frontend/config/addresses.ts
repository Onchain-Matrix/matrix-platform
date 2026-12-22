/**
 * Multi-chain address book for Onchain Matrix markets.
 * Replace placeholder market/vault addresses after deployment.
 */

export interface ChainAddresses {
  chainId: number;
  name: string;
  loanToken: `0x${string}`;
  collateralToken: `0x${string}`;
  chainlinkFeed: `0x${string}`;
  market?: `0x${string}`;
  vault?: `0x${string}`;
}

export const ADDRESS_BOOK: Record<number, ChainAddresses> = {
  // Ethereum
  1: {
    chainId: 1,
    name: "Ethereum",
    loanToken: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    collateralToken: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    chainlinkFeed: "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419",
    market: "0x0000000000000000000000000000000000000000",
    vault: "0x0000000000000000000000000000000000000000",
  },
  // Sepolia (simulated — broadcast pending)
  11155111: {
    chainId: 11155111,
    name: "Sepolia",
    loanToken: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    collateralToken: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    chainlinkFeed: "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419",
    market: "0x1D9F0897DeaeE5dF40C623fD56Be7968Ec77d216",
    vault: "0xE463563eF58b5098389caE573f3Abe633C99c566",
  },
  // BNB Chain
  56: {
    chainId: 56,
    name: "BNB Chain",
    loanToken: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
    collateralToken: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8",
    chainlinkFeed: "0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e",
    market: "0x0000000000000000000000000000000000000000",
    vault: "0x0000000000000000000000000000000000000000",
  },
  // Base
  8453: {
    chainId: 8453,
    name: "Base",
    loanToken: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    collateralToken: "0x4200000000000000000000000000000000000006",
    chainlinkFeed: "0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70",
    market: "0x0000000000000000000000000000000000000000",
    vault: "0x0000000000000000000000000000000000000000",
  },
};

export function getAddresses(chainId: number): ChainAddresses | undefined {
  return ADDRESS_BOOK[chainId];
}
