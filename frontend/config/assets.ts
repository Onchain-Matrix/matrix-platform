/**
 * Collateral assets and vaults for Onchain Matrix.
 * Focus on tokenized RWAs (stocks, commodities, metals) from legitimate issuers.
 */

export interface CollateralAsset {
  symbol: string;
  name: string;
  address: `0x${string}`;
  chainId: number;
  decimals: number;
  liquidityScore: number;
  volatilityScore: number;
  oracleReliability: number;
  marketCapUsd: number;
  recommendedLltv: number;     // basis points — ~6200 = 62% for equities (Morpho-style)
  notes: string;
  category?: string;           // "RWA Stock" | "RWA Commodity" | "RWA Metal"
  issuer?: string;
}

export interface VaultInfo {
  chainId: number;
  name: string;
  symbol: string;
  address?: `0x${string}`;
  acceptedAssets: string[];
  description: string;
}

export const COLLATERAL_ASSETS: CollateralAsset[] = [
  // --- Tokenized Stocks ---
  // Ethereum - Ondo
  {
    symbol: "NVDAon",
    name: "NVIDIA (Ondo)",
    address: "0x2D1F1c4C1aE2C1aE2C1aE2C1aE2C1aE2C1aE2C1a",
    chainId: 1,
    decimals: 18,
    liquidityScore: 70,
    volatilityScore: 55,
    oracleReliability: 85,
    marketCapUsd: 36_000_000,
    recommendedLltv: 6200,
    notes: "Ondo tokenized NVDA.",
    category: "RWA Stock",
    issuer: "Ondo",
  },
  {
    symbol: "TSLAon",
    name: "Tesla (Ondo)",
    address: "0xf6b1117ec07684D3958caD8BEb1b302bfD21103f",
    chainId: 1,
    decimals: 18,
    liquidityScore: 75,
    volatilityScore: 60,
    oracleReliability: 85,
    marketCapUsd: 25_000_000,
    recommendedLltv: 6200,
    notes: "Ondo tokenized TSLA.",
    category: "RWA Stock",
    issuer: "Ondo",
  },
  {
    symbol: "AAPLon",
    name: "Apple (Ondo)",
    address: "0xplaceholder_aaplon",
    chainId: 1,
    decimals: 18,
    liquidityScore: 72,
    volatilityScore: 40,
    oracleReliability: 85,
    marketCapUsd: 20_000_000,
    recommendedLltv: 6500,
    notes: "Ondo tokenized AAPL.",
    category: "RWA Stock",
    issuer: "Ondo",
  },
  {
    symbol: "MSFTon",
    name: "Microsoft (Ondo)",
    address: "0xplaceholder_msfton",
    chainId: 1,
    decimals: 18,
    liquidityScore: 70,
    volatilityScore: 35,
    oracleReliability: 85,
    marketCapUsd: 18_000_000,
    recommendedLltv: 6500,
    notes: "Ondo tokenized MSFT.",
    category: "RWA Stock",
    issuer: "Ondo",
  },
  {
    symbol: "AMZNon",
    name: "Amazon (Ondo)",
    address: "0xplaceholder_amznon",
    chainId: 1,
    decimals: 18,
    liquidityScore: 68,
    volatilityScore: 45,
    oracleReliability: 85,
    marketCapUsd: 15_000_000,
    recommendedLltv: 6200,
    notes: "Ondo tokenized AMZN.",
    category: "RWA Stock",
    issuer: "Ondo",
  },
  // Ethereum - xStocks
  {
    symbol: "NVDAx",
    name: "NVIDIA (xStocks)",
    address: "0xplaceholder_nvdax",
    chainId: 1,
    decimals: 18,
    liquidityScore: 65,
    volatilityScore: 55,
    oracleReliability: 82,
    marketCapUsd: 150_000_000,
    recommendedLltv: 6200,
    notes: "xStocks (Backed) NVDA.",
    category: "RWA Stock",
    issuer: "xStocks",
  },
  {
    symbol: "TSLAx",
    name: "Tesla (xStocks)",
    address: "0x8aD3c73F833d3F9A523aB01476625F269aEB7Cf0",
    chainId: 1,
    decimals: 18,
    liquidityScore: 68,
    volatilityScore: 60,
    oracleReliability: 82,
    marketCapUsd: 50_000_000,
    recommendedLltv: 6200,
    notes: "xStocks Tesla.",
    category: "RWA Stock",
    issuer: "xStocks",
  },
  {
    symbol: "AAPLx",
    name: "Apple (xStocks)",
    address: "0x9d275685dC284C8eB1C79f6ABA7a63Dc75ec890a",
    chainId: 1,
    decimals: 18,
    liquidityScore: 70,
    volatilityScore: 40,
    oracleReliability: 82,
    marketCapUsd: 40_000_000,
    recommendedLltv: 6500,
    notes: "xStocks Apple.",
    category: "RWA Stock",
    issuer: "xStocks",
  },
  {
    symbol: "GOOGLx",
    name: "Alphabet (xStocks)",
    address: "0xplaceholder_googlx",
    chainId: 1,
    decimals: 18,
    liquidityScore: 66,
    volatilityScore: 42,
    oracleReliability: 82,
    marketCapUsd: 30_000_000,
    recommendedLltv: 6400,
    notes: "xStocks Alphabet.",
    category: "RWA Stock",
    issuer: "xStocks",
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
    recommendedLltv: 6200,
    notes: "Binance bStocks NVDA.",
    category: "RWA Stock",
    issuer: "bStocks",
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
    recommendedLltv: 6200,
    notes: "Binance bStocks TSLA.",
    category: "RWA Stock",
    issuer: "bStocks",
  },
  {
    symbol: "AAPLB",
    name: "Apple (bStocks)",
    address: "0xplaceholder_aaplb",
    chainId: 56,
    decimals: 18,
    liquidityScore: 72,
    volatilityScore: 40,
    oracleReliability: 80,
    marketCapUsd: 35_000_000,
    recommendedLltv: 6500,
    notes: "Binance bStocks AAPL.",
    category: "RWA Stock",
    issuer: "bStocks",
  },

  // --- Commodities & Metals ---
  {
    symbol: "PAXG",
    name: "PAX Gold",
    address: "0x45804880De22913dAFE09f4980848ECE6EcbAf78",
    chainId: 1,
    decimals: 18,
    liquidityScore: 90,
    volatilityScore: 25,
    oracleReliability: 95,
    marketCapUsd: 500_000_000,
    recommendedLltv: 7500,
    notes: "Tokenized gold (1 token ≈ 1 troy oz).",
    category: "RWA Metal",
    issuer: "Paxos",
  },
  {
    symbol: "XAUT",
    name: "Tether Gold",
    address: "0x68749665FF8D2d112Fa859AA293F07A622782F38",
    chainId: 1,
    decimals: 6,
    liquidityScore: 85,
    volatilityScore: 25,
    oracleReliability: 92,
    marketCapUsd: 400_000_000,
    recommendedLltv: 7500,
    notes: "Tokenized gold.",
    category: "RWA Metal",
    issuer: "Tether",
  },
  {
    symbol: "SLVon",
    name: "iShares Silver Trust (Ondo)",
    address: "0xplaceholder_slvon",
    chainId: 1,
    decimals: 18,
    liquidityScore: 60,
    volatilityScore: 35,
    oracleReliability: 80,
    marketCapUsd: 23_000_000,
    recommendedLltv: 7000,
    notes: "Ondo tokenized silver ETF.",
    category: "RWA Metal",
    issuer: "Ondo",
  },
  {
    symbol: "GLDx",
    name: "SPDR Gold Shares (xStocks)",
    address: "0xplaceholder_gldx",
    chainId: 1,
    decimals: 18,
    liquidityScore: 65,
    volatilityScore: 25,
    oracleReliability: 82,
    marketCapUsd: 7_000_000,
    recommendedLltv: 7500,
    notes: "xStocks tokenized gold ETF.",
    category: "RWA Metal",
    issuer: "xStocks",
  },
  {
    symbol: "OILon",
    name: "Oil (Ondo)",
    address: "0xplaceholder_oilon",
    chainId: 1,
    decimals: 18,
    liquidityScore: 55,
    volatilityScore: 50,
    oracleReliability: 75,
    marketCapUsd: 12_000_000,
    recommendedLltv: 5800,
    notes: "Ondo tokenized oil exposure.",
    category: "RWA Commodity",
    issuer: "Ondo",
  },
  {
    symbol: "GASx",
    name: "Natural Gas (xStocks)",
    address: "0xplaceholder_gasx",
    chainId: 1,
    decimals: 18,
    liquidityScore: 50,
    volatilityScore: 55,
    oracleReliability: 75,
    marketCapUsd: 8_000_000,
    recommendedLltv: 5500,
    notes: "xStocks natural gas.",
    category: "RWA Commodity",
    issuer: "xStocks",
  },
];

export const VAULTS: VaultInfo[] = [
  {
    chainId: 1,
    name: "Matrix Ethereum Vault",
    symbol: "mETH",
    acceptedAssets: ["USDC", "USDT"],
    description: "Treasury vault for Ethereum. Accepts USDC and USDT equally.",
  },
  {
    chainId: 56,
    name: "Matrix BNB Vault",
    symbol: "mBNB",
    acceptedAssets: ["USDC", "USDT"],
    description: "Treasury vault for BNB Chain. Accepts USDC and USDT equally.",
  },
  {
    chainId: 8453,
    name: "Matrix Base Vault",
    symbol: "mBASE",
    acceptedAssets: ["USDC", "USDT"],
    description: "Treasury vault for Base. Accepts USDC and USDT equally.",
  },
  {
    chainId: 11155111,
    name: "Matrix Sepolia Vault",
    symbol: "mSEP",
    address: "0x9110961275b68Fd829A5d14A8eD10Dd4fc5B9655",
    acceptedAssets: ["USDC", "USDT"],
    description: "Testnet treasury vault for Sepolia.",
  },
];

export function getCollateralByChain(chainId: number): CollateralAsset[] {
  return COLLATERAL_ASSETS.filter((a) => a.chainId === chainId);
}

export function getVaultByChain(chainId: number): VaultInfo | undefined {
  return VAULTS.find((v) => v.chainId === chainId);
}
