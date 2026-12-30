import { ADDRESS_BOOK } from "./addresses";

export const MATRIX_MARKET_ABI = [
  { name: "getUtilization", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "totalSupplyAssets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "totalBorrowAssets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "userSupplyAssets", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "userBorrowAssets", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "collateralBalance", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "healthFactor", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "getRates", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "borrowRatePerSecond", type: "uint256" }, { name: "supplyRatePerSecond", type: "uint256" }] },
  { name: "getPrice", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "maxBorrow", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "getAvailableToBorrow", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "reserveFactor", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "supplyCap", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "borrowCap", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "availableLiquidity", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getCloseFactor", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "estimateSeize", type: "function", stateMutability: "view", inputs: [{ name: "borrower", type: "address" }, { name: "repayAssets", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "getMarketSnapshot", type: "function", stateMutability: "view", inputs: [], outputs: [
    { name: "supplyAssets", type: "uint256" },
    { name: "borrowAssets", type: "uint256" },
    { name: "util", type: "uint256" },
    { name: "availLiq", type: "uint256" },
    { name: "borrowRate", type: "uint256" },
    { name: "supplyRate", type: "uint256" },
    { name: "price", type: "uint256" },
    { name: "supplyCap_", type: "uint256" },
    { name: "borrowCap_", type: "uint256" }
  ] },
  { name: "availableUnderCaps", type: "function", stateMutability: "view", inputs: [], outputs: [
    { name: "supplyRemaining", type: "uint256" },
    { name: "borrowRemaining", type: "uint256" }
  ] },
  { name: "getUserPosition", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [
    { name: "supplied", type: "uint256" },
    { name: "borrowed", type: "uint256" },
    { name: "collateral", type: "uint256" },
    { name: "hf", type: "uint256" },
    { name: "maxBorrow_", type: "uint256" }
  ] },
  { name: "getAccruedUserPosition", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [
    { name: "supplied", type: "uint256" },
    { name: "borrowed", type: "uint256" },
    { name: "collateral", type: "uint256" },
    { name: "hf", type: "uint256" },
    { name: "maxBorrow_", type: "uint256" }
  ] },
  { name: "getCurrentLTV", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "getLiquidationPrice", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "getRiskIndicators", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [
    { name: "hf", type: "uint256" },
    { name: "currentLTV", type: "uint256" },
    { name: "liqPrice", type: "uint256" },
    { name: "borrowCapacity", type: "uint256" },
    { name: "lowHFWarning", type: "bool" },
    { name: "highUtilWarning", type: "bool" }
  ] },
  { name: "getBorrowCapacity", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "getAnnualizedRates", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "borrowAPY", type: "uint256" }, { name: "supplyAPY", type: "uint256" }] },
  { name: "getRatesAtUtilization", type: "function", stateMutability: "view", inputs: [{ name: "util", type: "uint256" }], outputs: [{ name: "borrowRatePerSecond", type: "uint256" }, { name: "supplyRatePerSecond", type: "uint256" }] },
  { name: "getDistanceToLiquidation", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "availableUnderDebtCeiling", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "debtCeiling", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "protocolReserves", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getFlashLoanPremium", type: "function", stateMutability: "pure", inputs: [{ name: "amount", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "eModeEnabled", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "bool" }] },
  { name: "eModeLLTV", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getEffectiveLLTV", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "baseLLTV", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "owner", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { name: "paused", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "bool" }] },
  { name: "liquidationIncentive", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "flashLoan", type: "function", stateMutability: "nonpayable", inputs: [{ name: "receiverAddress", type: "address" }, { name: "amount", type: "uint256" }, { name: "params", type: "bytes" }], outputs: [] },
  { name: "supply", type: "function", stateMutability: "nonpayable", inputs: [{ name: "assets", type: "uint256" }], outputs: [] },
  { name: "borrow", type: "function", stateMutability: "nonpayable", inputs: [{ name: "assets", type: "uint256" }], outputs: [] },
  { name: "repay", type: "function", stateMutability: "nonpayable", inputs: [{ name: "assets", type: "uint256" }], outputs: [] },
  { name: "supplyCollateral", type: "function", stateMutability: "nonpayable", inputs: [{ name: "amount", type: "uint256" }], outputs: [] },
  { name: "withdrawCollateral", type: "function", stateMutability: "nonpayable", inputs: [{ name: "amount", type: "uint256" }], outputs: [] },
  { name: "liquidate", type: "function", stateMutability: "nonpayable", inputs: [{ name: "borrower", type: "address" }, { name: "repayAssets", type: "uint256" }], outputs: [] },
  { name: "withdraw", type: "function", stateMutability: "nonpayable", inputs: [{ name: "assets", type: "uint256" }], outputs: [] },
  { name: "setEMode", type: "function", stateMutability: "nonpayable", inputs: [{ name: "lltv", type: "uint256" }], outputs: [] },
  { name: "setReserveFactor", type: "function", stateMutability: "nonpayable", inputs: [{ name: "rf", type: "uint256" }], outputs: [] },
  { name: "setCaps", type: "function", stateMutability: "nonpayable", inputs: [{ name: "_supplyCap", type: "uint256" }, { name: "_borrowCap", type: "uint256" }], outputs: [] },
  { name: "setDebtCeiling", type: "function", stateMutability: "nonpayable", inputs: [{ name: "_ceiling", type: "uint256" }], outputs: [] },
  { name: "setPaused", type: "function", stateMutability: "nonpayable", inputs: [{ name: "_paused", type: "bool" }], outputs: [] },
  { name: "setLiquidationIncentive", type: "function", stateMutability: "nonpayable", inputs: [{ name: "_incentive", type: "uint256" }], outputs: [] },
  { name: "withdrawReserves", type: "function", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [] },
  { name: "getSymbols", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "loanSymbol", type: "string" }, { name: "collSymbol", type: "string" }] },
  { name: "getMarketDetails", type: "function", stateMutability: "view", inputs: [], outputs: [
    { name: "loan", type: "address" },
    { name: "coll", type: "address" },
    { name: "loanSym", type: "string" },
    { name: "collSym", type: "string" },
    { name: "baseLltv", type: "uint256" },
    { name: "effectiveLltv", type: "uint256" },
    { name: "eMode", type: "bool" },
    { name: "rf", type: "uint256" }
  ] },
  { name: "loanToken", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { name: "collateralToken", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { name: "isolationMode", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "bool" }] },
  { name: "isInIsolationMode", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "bool" }] },
] as const;

export const MATRIX_FACTORY_ABI = [
  { name: "getDeployedMarkets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address[]" }] },
  { name: "marketCount", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "isMarket", type: "function", stateMutability: "view", inputs: [{ name: "market", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "getMarketDetails", type: "function", stateMutability: "view", inputs: [{ name: "market", type: "address" }], outputs: [
    { name: "loan", type: "address" },
    { name: "coll", type: "address" },
    { name: "lltv", type: "uint256" },
    { name: "eMode", type: "bool" },
    { name: "rf", type: "uint256" }
  ] },
  { name: "getFullMarketInfo", type: "function", stateMutability: "view", inputs: [{ name: "market", type: "address" }], outputs: [
    { name: "loan", type: "address" },
    { name: "coll", type: "address" },
    { name: "baseLltv", type: "uint256" },
    { name: "effectiveLltv", type: "uint256" },
    { name: "eMode", type: "bool" },
    { name: "rf", type: "uint256" },
    { name: "supplyCap", type: "uint256" },
    { name: "borrowCap", type: "uint256" },
    { name: "debtCeiling", type: "uint256" },
    { name: "reserves", type: "uint256" },
    { name: "paused", type: "bool" }
  ] },
  { name: "getAllMarketsFullInfo", type: "function", stateMutability: "view", inputs: [], outputs: [
    { name: "markets", type: "address[]" },
    { name: "loans", type: "address[]" },
    { name: "colls", type: "address[]" },
    { name: "baseLltvs", type: "uint256[]" },
    { name: "effectiveLltvs", type: "uint256[]" },
    { name: "eModes", type: "bool[]" },
    { name: "rfs", type: "uint256[]" },
    { name: "supplyCaps", type: "uint256[]" },
    { name: "borrowCaps", type: "uint256[]" },
    { name: "debtCeilings", type: "uint256[]" },
    { name: "reservesList", type: "uint256[]" },
    { name: "pausedList", type: "bool[]" }
  ] },
  { name: "getMarketSymbols", type: "function", stateMutability: "view", inputs: [{ name: "market", type: "address" }], outputs: [
    { name: "loanSymbol", type: "string" },
    { name: "collSymbol", type: "string" }
  ] },
  { name: "getAllMarketSymbols", type: "function", stateMutability: "view", inputs: [], outputs: [
    { name: "loanSymbols", type: "string[]" },
    { name: "collSymbols", type: "string[]" }
  ] },
  { name: "getAggregateReserves", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getAggregateAvailableLiquidity", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getAllMarketsAvailableLiquidity", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getAllMarketsUtilization", type: "function", stateMutability: "view", inputs: [], outputs: [
    { name: "utils", type: "uint256[]" },
    { name: "supplyRates", type: "uint256[]" },
    { name: "borrowRates", type: "uint256[]" }
  ] },
  { name: "pauseAll", type: "function", stateMutability: "nonpayable", inputs: [{ name: "_paused", type: "bool" }], outputs: [] },
  { name: "deployMarket", type: "function", stateMutability: "nonpayable", inputs: [
    { name: "loanToken", type: "address" },
    { name: "collateralToken", type: "address" },
    { name: "oracle", type: "address" },
    { name: "irm", type: "address" },
    { name: "lltv", type: "uint256" }
  ], outputs: [{ name: "market", type: "address" }] },
  { name: "deployMarketWithParams", type: "function", stateMutability: "nonpayable", inputs: [
    { name: "loanToken", type: "address" },
    { name: "collateralToken", type: "address" },
    { name: "oracle", type: "address" },
    { name: "irm", type: "address" },
    { name: "lltv", type: "uint256" },
    { name: "reserveFactor", type: "uint256" },
    { name: "supplyCap", type: "uint256" },
    { name: "borrowCap", type: "uint256" },
    { name: "debtCeiling", type: "uint256" }
  ], outputs: [{ name: "market", type: "address" }] },
  { name: "deployMarketWithEMode", type: "function", stateMutability: "nonpayable", inputs: [
    { name: "loanToken", type: "address" },
    { name: "collateralToken", type: "address" },
    { name: "oracle", type: "address" },
    { name: "irm", type: "address" },
    { name: "lltv", type: "uint256" },
    { name: "eModeLLTV", type: "uint256" }
  ], outputs: [{ name: "market", type: "address" }] },
  { name: "deployMarketFull", type: "function", stateMutability: "nonpayable", inputs: [
    { name: "loanToken", type: "address" },
    { name: "collateralToken", type: "address" },
    { name: "oracle", type: "address" },
    { name: "irm", type: "address" },
    { name: "lltv", type: "uint256" },
    { name: "reserveFactor", type: "uint256" },
    { name: "supplyCap", type: "uint256" },
    { name: "borrowCap", type: "uint256" },
    { name: "debtCeiling", type: "uint256" },
    { name: "eModeLLTV", type: "uint256" }
  ], outputs: [{ name: "market", type: "address" }] },
] as const;

export const MATRIX_TIMELOCK_ABI = [
  { name: "delay", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "queueSetReserveFactor", type: "function", stateMutability: "nonpayable", inputs: [{ name: "market", type: "address" }, { name: "rf", type: "uint256" }], outputs: [{ type: "bytes32" }] },
  { name: "queueSetEMode", type: "function", stateMutability: "nonpayable", inputs: [{ name: "market", type: "address" }, { name: "lltv", type: "uint256" }], outputs: [{ type: "bytes32" }] },
  { name: "queueSetCaps", type: "function", stateMutability: "nonpayable", inputs: [{ name: "market", type: "address" }, { name: "supplyCap", type: "uint256" }, { name: "borrowCap", type: "uint256" }], outputs: [{ type: "bytes32" }] },
  { name: "queueSetDebtCeiling", type: "function", stateMutability: "nonpayable", inputs: [{ name: "market", type: "address" }, { name: "ceiling", type: "uint256" }], outputs: [{ type: "bytes32" }] },
  { name: "queueSetPaused", type: "function", stateMutability: "nonpayable", inputs: [{ name: "market", type: "address" }, { name: "paused", type: "bool" }], outputs: [{ type: "bytes32" }] },
  { name: "queueSetLiquidationIncentive", type: "function", stateMutability: "nonpayable", inputs: [{ name: "market", type: "address" }, { name: "incentive", type: "uint256" }], outputs: [{ type: "bytes32" }] },
  { name: "queueWithdrawReserves", type: "function", stateMutability: "nonpayable", inputs: [{ name: "market", type: "address" }, { name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bytes32" }] },
  { name: "queueTransferOwnership", type: "function", stateMutability: "nonpayable", inputs: [{ name: "market", type: "address" }, { name: "newOwner", type: "address" }], outputs: [{ type: "bytes32" }] },
  { name: "execute", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "bytes32" }], outputs: [] },
  { name: "cancel", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "bytes32" }], outputs: [] },
] as const;

export const MARKET_ADDRESSES: Record<number, `0x${string}`> = Object.fromEntries(
  Object.entries(ADDRESS_BOOK).map(([id, a]) => [Number(id), a.market || "0x0000000000000000000000000000000000000000"])
) as Record<number, `0x${string}`>;

export const LOAN_TOKENS: Record<number, `0x${string}`> = Object.fromEntries(
  Object.entries(ADDRESS_BOOK).map(([id, a]) => [Number(id), a.loanToken])
) as Record<number, `0x${string}`>;

export const COLLATERAL_TOKENS: Record<number, `0x${string}`> = Object.fromEntries(
  Object.entries(ADDRESS_BOOK).map(([id, a]) => [Number(id), a.collateralToken])
) as Record<number, `0x${string}`>;
