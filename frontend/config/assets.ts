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
}

export interface VaultInfo {
  chainId: number;
  name: string;
  symbol: string;              // vault share symbol
  address?: `0x${string}`;     // deployed vault address
  acceptedAssets: string[];    // symbols accepted (USDC, USDT, etc.)
  description: string;
}

export const COLLATERAL_ASSETS: CollateralAsset[] = [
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
    notes: "Liquid staking derivative, good oracle coverage, lower volatility than pure ETH.",
  },
  {
    symbol: "rETH",
    name: "Rocket Pool ETH",
    address: "0xae78736Cd615f374D3085123A210448E74Fc6393",
    chainId: 1,
    decimals: 18,
    liquidityScore: 75,
    volatilityScore: 43,
    oracleReliability: 92,
    marketCapUsd: 3_500_000_000,
    recommendedLltv: 8000,
    notes: "Established LSD with reliable feeds.",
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
    notes: "Native asset of BNB Chain, highest local liquidity.",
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
    notes: "Canonical WETH on Base, strong Aerodrome and Uniswap liquidity.",
  },
  {
    symbol: "cbETH",
    name: "Coinbase Wrapped Staked ETH",
    address: "0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22",
    chainId: 8453,
    decimals: 18,
    liquidityScore: 80,
    volatilityScore: 42,
    oracleReliability: 94,
    marketCapUsd: 2_800_000_000,
    recommendedLltv: 8200,
    notes: "Coinbase LSD, good liquidity on Base.",
  },
  {
    symbol: "wstETH",
    name: "Wrapped stETH",
    address: "0xc1CBa3fCea344f92D9239c08C0568f6F2F0ee452",
    chainId: 8453,
    decimals: 18,
    liquidityScore: 78,
    volatilityScore: 42,
    oracleReliability: 93,
    marketCapUsd: 35_000_000_000,
    recommendedLltv: 8100,
    notes: "Bridged/canonical wstETH on Base.",
  },
  // Sepolia (placeholders for testing)
  {
    symbol: "WETH",
    name: "Wrapped Ether (Sepolia)",
    address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    chainId: 11155111,
    decimals: 18,
    liquidityScore: 50,
    volatilityScore: 45,
    oracleReliability: 70,
    marketCapUsd: 0,
    recommendedLltv: 8000,
    notes: "Testnet placeholder. Use mock tokens for full testing.",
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
