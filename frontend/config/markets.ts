/**
 * Known isolated markets per chain.
 * Used by the frontend market selector.
 * Add new markets here after they are deployed via MatrixFactory.
 */

export interface MarketInfo {
  address: `0x${string}`;
  name: string;
  loanSymbol: string;
  collateralSymbol: string;
  lltv: number; // basis points, e.g. 8600 = 86%
}

export const MARKETS_BY_CHAIN: Record<number, MarketInfo[]> = {
  11155111: [
    {
      address: "0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804",
      name: "USDC / WETH (Sepolia)",
      loanSymbol: "USDC",
      collateralSymbol: "WETH",
      lltv: 8600,
    },
    // Placeholder for future RWA markets deployed via factory
    // {
    //   address: "0x...",
    //   name: "USDC / NVDAon",
    //   loanSymbol: "USDC",
    //   collateralSymbol: "NVDAon",
    //   lltv: 6200,
    // },
  ],
  97: [
    {
      address: "0xb0D4240173f09B7A5c5F4Ad0329C158a0213827f",
      name: "USDC / ETH (BNB Testnet)",
      loanSymbol: "USDC",
      collateralSymbol: "ETH",
      lltv: 8600,
    },
  ],
  1: [],
  56: [],
  8453: [],
};

export function getMarketsForChain(chainId: number): MarketInfo[] {
  return MARKETS_BY_CHAIN[chainId] || [];
}
