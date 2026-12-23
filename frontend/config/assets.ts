/**
 * Collateral assets and vaults for Onchain Matrix.
 * Collateral includes quality metrics used for acceptance and risk parameters.
 * Vaults are one per chain (stablecoin-agnostic).
 */

export interface CollateralAsset {
  symbol: string;
  name: string;
  address: `0x${string}`;
  chainId: number;
  decimals: number;
  // Quality metrics (used for listing and risk)
  liquidityScore: number;      // 0-100, higher = deeper on-chain liquidity
  volatilityScore: number;     // 0-100, lower = better for collateral
  oracleReliability: number;   // 0-100, Chainlink + backup availability
  marketCapUsd: number;        // approximate
  recommendedLltv: number;     // basis points, e.g. 8600 = 86%
  notes: string;
  // Optional LP / yield metrics for RWA pools
  lpApr?: string;              // approximate fee APR for providing liquidity
  volume24h?: string;          // 24h trading volume
  poolSize?: string;           // main DEX pool TVL
  category?: string;           // e.g. "RWA Stock"
}

export interface VaultInfo {
  chainId: number;
  name: string;
  symbol: string;              // vault share symbol
  address?: `0x${string}`;
  acceptedAssets: string[];
  description: string;
}

export const COLLATERAL_ASSETS: CollateralAsset[] = [
  // --- Traditional --- 
  // Ethereum
  {
    symbol: "WETH",
    name: "Wrapped Ether",
    address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    chainId: 1,
    decimals: 18,
    liquidityScore: 98,
    volatilityScore: 45,
    oracleReliability: 99,
    marketCapUsd: 400_000_000_000,
    recommendedLltv: 8600,
    notes: "Highest liquidity, primary Chainlink ETH/USD feed, deep Uniswap/Curve pools.",
  },
  {
    symbol: "WBTC",
    name: "Wrapped Bitcoin",
    address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599",
    chainId: 1,
    decimals: 8,
    liquidityScore: 92,
    volatilityScore: 50,
    oracleReliability: 98,
    marketCapUsd: 1_300_000_000_000,
    recommendedLltv: 8000,
    notes: "Strong liquidity, reliable BTC/USD Chainlink feed.",
  },
  {
    symbol: "wstETH",
    name: "Wrapped stETH",
    address: "0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0",
    chainId: 1,
    decimals: 18,
    liquidityScore: 85,
    volatilityScore: 42,
    oracleReliability: 95,
    marketCapUsd: 35_000_000_000,
    recommendedLltv: 8200,
    notes: "Liquid staking derivative, good oracle coverage.",
  },
  // BNB Chain
  {
    symbol: "ETH",
    name: "Binance-Peg Ethereum",
    address: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8",
    chainId: 56,
    decimals: 18,
    liquidityScore: 90,
    volatilityScore: 45,
    oracleReliability: 96,
    marketCapUsd: 400_000_000_000,
    recommendedLltv: 8500,
    notes: "Deep liquidity on PancakeSwap and other BSC DEXes.",
  },
  {
    symbol: "BTCB",
    name: "Binance-Peg Bitcoin",
    address: "0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c",
    chainId: 56,
    decimals: 18,
    liquidityScore: 88,
    volatilityScore: 50,
    oracleReliability: 95,
    marketCapUsd: 1_300_000_000_000,
    recommendedLltv: 8000,
    notes: "Widely used on BSC, solid oracle support.",
  },
  {
    symbol: "WBNB",
    name: "Wrapped BNB",
    address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c",
    chainId: 56,
    decimals: 18,
    liquidityScore: 95,
    volatilityScore: 55,
    oracleReliability: 97,
    marketCapUsd: 90_000_000_000,
    recommendedLltv: 7800,
    notes: "Native asset of BNB Chain.",
  },
  // Base
  {
    symbol: "WETH",
    name: "Wrapped Ether",
    address: "0x4200000000000000000000000000000000000006",
    chainId: 8453,
    decimals: 18,
    liquidityScore: 94,
    volatilityScore: 45,
    oracleReliability: 98,
    marketCapUsd: 400_000_000_000,
    recommendedLltv: 8600,
    notes: "Canonical WETH on Base.",
  },

  // --- Tokenized Stocks / RWAs ---
  // Ethereum - Ondo
  {
    symbol: "NVDAon",
    name: "NVIDIA (Ondo Tokenized)",
    address: "0x2D1F1c4C1aE2C1aE2C1aE2C1aE2C1aE2C1aE2C1a",
    chainId: 1,
    decimals: 18,
    liquidityScore: 70,
    volatilityScore: 55,
    oracleReliability: 85,
    marketCapUsd: 36_000_000,
    recommendedLltv: 7000,
    notes: "Ondo tokenized NVDA. Good secondary markets. LP APR varies with volume.",
    lpApr: "3–50%",
    volume24h: "$1–4M",
    poolSize: "$1.5–3M",
    category: "RWA Stock",
  },
  {
    symbol: "TSLAon",
    name: "Tesla (Ondo Tokenized)",
    address: "0xF6b1... placeholder",
    chainId: 1,
    decimals: 18,
    liquidityScore: 75,
    volatilityScore: 60,
    oracleReliability: 85,
    marketCapUsd: 25_000_000,
    recommendedLltv: 6800,
    notes: "Ondo tokenized TSLA. Strong volume on Ethereum.",
    lpApr: "2–20%",
    volume24h: "$3–4M",
    poolSize: "$2–9M",
    category: "RWA Stock",
  },
  // BNB Chain - bStocks
  {
    symbol: "NVDAB",
    name: "NVIDIA (bStocks)",
    address: "0x02fca66c1d1afb4e2a7884261eb00f63598a7436",
    chainId: 56,
    decimals: 18,
    liquidityScore: 80,
    volatilityScore: 55,
    oracleReliability: 80,
    marketCapUsd: 170_000_000,
    recommendedLltv: 7200,
    notes: "Binance bStocks NVDA. Highest volume among tokenized stocks. Strong PancakeSwap pools.",
    lpApr: "10–30%",
    volume24h: "$40–90M",
    poolSize: "$0.5–1.3M",
    category: "RWA Stock",
  },
  {
    symbol: "TSLAB",
    name: "Tesla (bStocks)",
    address: "0xplaceholder_tslab",
    chainId: 56,
    decimals: 18,
    liquidityScore: 75,
    volatilityScore: 60,
    oracleReliability: 80,
    marketCapUsd: 50_000_000,
    recommendedLltv: 7000,
    notes: "Binance bStocks TSLA. Solid BSC liquidity.",
    lpApr: "5–25%",
    volume24h: "High",
    poolSize: "Decent",
    category: "RWA Stock",
  },
  // Ethereum / multi - xStocks (example on ETH)
  {
    symbol: "NVDAx",
    name: "NVIDIA (xStock)",
    address: "0xplaceholder_nvdax_eth",
    chainId: 1,
    decimals: 18,
    liquidityScore: 65,
    volatilityScore: 55,
    oracleReliability: 82,
    marketCapUsd: 150_000_000,
    recommendedLltv: 7000,
    notes: "xStocks (Backed) NVDA. Available on multiple chains. Kamino vaults up to ~5%.",
    lpApr: "8–35% (Solana)",
    volume24h: "$0.7–1.2M spot",
    poolSize: "$1–5M",
    category: "RWA Stock",
  },
  {
    symbol: "TSLAx",
    name: "Tesla (xStock)",
    address: "0xplaceholder_tslax",
    chainId: 1,
    decimals: 18,
    liquidityScore: 68,
    volatilityScore: 60,
    oracleReliability: 82,
    marketCapUsd: 50_000_000,
    recommendedLltv: 6800,
    notes: "xStocks Tesla. Strong multi-chain presence.",
    lpApr: "5–20%",
    volume24h: "$1–8M",
    poolSize: "$1–5M",
    category: "RWA Stock",
  },
];

export const VAULTS: VaultInfo[] = [
  {
    chainId: 1,
    name: "Matrix Ethereum Vault",
    symbol: "mETH",
    acceptedAssets: ["USDC", "USDT", "DAI"],
    description: "Single vault per chain accepting major stablecoins. Allocates across lending and RWA strategies on Ethereum.",
  },
  {
    chainId: 56,
    name: "Matrix BNB Vault",
    symbol: "mBNB",
    acceptedAssets: ["USDC", "USDT", "BUSD"],
    description: "Single vault for BNB Chain. Accepts major stablecoins without distinguishing USDT vs USDC.",
  },
  {
    chainId: 8453,
    name: "Matrix Base Vault",
    symbol: "mBASE",
    acceptedAssets: ["USDC", "USDT"],
    description: "Single vault for Base. Stablecoin deposits are fungible within the vault.",
  },
  {
    chainId: 11155111,
    name: "Matrix Sepolia Vault",
    symbol: "mSEP",
    address: "0x9110961275b68Fd829A5d14A8eD10Dd4fc5B9655",
    acceptedAssets: ["USDC", "USDT"],
    description: "Testnet vault for Sepolia.",
  },
];

export function getCollateralByChain(chainId: number): CollateralAsset[] {
  return COLLATERAL_ASSETS.filter((a) => a.chainId === chainId);
}

export function getVaultByChain(chainId: number): VaultInfo | undefined {
  return VAULTS.find((v) => v.chainId === chainId);
}
