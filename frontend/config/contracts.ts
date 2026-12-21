export const MATRIX_MARKET_ABI = [
  { name: "getUtilization", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "totalSupplyAssets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "totalBorrowAssets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "userSupplyAssets", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "userBorrowAssets", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "collateralBalance", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "supply", type: "function", stateMutability: "nonpayable", inputs: [{ name: "assets", type: "uint256" }], outputs: [] },
  { name: "borrow", type: "function", stateMutability: "nonpayable", inputs: [{ name: "assets", type: "uint256" }], outputs: [] },
  { name: "repay", type: "function", stateMutability: "nonpayable", inputs: [{ name: "assets", type: "uint256" }], outputs: [] },
  { name: "supplyCollateral", type: "function", stateMutability: "nonpayable", inputs: [{ name: "amount", type: "uint256" }], outputs: [] },
] as const;

export const MARKET_ADDRESSES: Record<number, `0x${string}`> = {
  1: "0x0000000000000000000000000000000000000000",
  56: "0x0000000000000000000000000000000000000000",
  8453: "0x0000000000000000000000000000000000000000",
  4663: "0x0000000000000000000000000000000000000000",
};
