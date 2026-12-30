/**
 * Multi-chain address book for Onchain Matrix.
 * All contracts deployed from the same owner: 0x06174575CAa02D508Ce45b194bD868C3b434BeFA
 *
 * Live testnet deployments:
 * - Sepolia: upgradeable market + vault (UUPS proxies) — use DeploySepoliaTest.s.sol for full e2e (factory + e-mode market + flash + timelock)
 * - BNB Testnet: market + vault set (older non-upgradeable)
 *
 * Mainnet readiness (Ethereum / Base / BNB):
 * - Placeholders below use real USDC / WETH / Chainlink feeds.
 * - After GitHub Actions or manual deploy of MatrixFactory + markets, update market/factory/timelock fields.
 * - Run VerifyDeployment.s.sol post-deploy to confirm ownership, LLTV, RF, caps, indexes, isolation count.
 * - Transfer ownership to MatrixTimelock (or multi-sig) after verification.
 * - For RWA: deploy isolated markets via factory.deployMarketFull with lower LLTV (e.g. 62% for equities) then factory.setMarketIsolationMode(true).
 * - Use factory.getAllMarketsRiskOverview and getIsolationMarketCount for risk dashboards.
 * - See docs/MAINNET_READINESS.md for full checklist.
 *
 * Factory addresses are placeholders until deployed for multi-market discovery.
 * After deploying MatrixFactory (or via DeploySepoliaTest.s.sol), update the factory field
 * so MarketsView can dynamically list getDeployedMarkets() + aggregate reserves/liquidity + isolation status.
 * Timelock: deploy via DeployTimelock.s.sol (or included in Sepolia script) and set the field for queue helper UI.
 */

export const DEPLOYER = "0x06174575CAa02D508Ce45b194bD868C3b434BeFA" as const;

export interface ChainAddresses {
  chainId: number;
  name: string;
  loanToken: `0x${string}`;
  collateralToken: `0x${string}`;
  chainlinkFeed: `0x${string}`;
  market?: `0x${string}`;
  vault?: `0x${string}`;
  factory?: `0x${string}`;
  timelock?: `0x${string}`;
}

export const ADDRESS_BOOK: Record<number, ChainAddresses> = {
  1: {
    chainId: 1,
    name: "Ethereum",
    loanToken: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", // USDC
    collateralToken: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", // WETH (or RWA like NVDAon)
    chainlinkFeed: "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419", // ETH/USD
    market: "0x0000000000000000000000000000000000000000",
    vault: "0x0000000000000000000000000000000000000000",
    factory: "0x0000000000000000000000000000000000000000",
    timelock: "0x0000000000000000000000000000000000000000",
  },
  11155111: {
    chainId: 11155111,
    name: "Sepolia",
    loanToken: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", // replace with mock from DeploySepoliaTest if using mocks
    collateralToken: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    chainlinkFeed: "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419",
    market: "0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804", // Market Proxy (upgradeable)
    vault: "0x9873a23F57f7bAdA8Db239e51Ae29d1Fe0c33515",  // Vault Proxy (upgradeable)
    factory: "0x0000000000000000000000000000000000000000", // Update after DeploySepoliaTest.s.sol for dynamic MarketsView + aggregate risk + isolation overview
    timelock: "0x0000000000000000000000000000000000000000", // Update after DeploySepoliaTest.s.sol for queue helpers
  },
  56: {
    chainId: 56,
    name: "BNB Chain",
    loanToken: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", // USDC
    collateralToken: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8", // ETH
    chainlinkFeed: "0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e", // ETH/USD
    market: "0x0000000000000000000000000000000000000000",
    vault: "0x0000000000000000000000000000000000000000",
    factory: "0x0000000000000000000000000000000000000000",
    timelock: "0x0000000000000000000000000000000000000000",
  },
  97: {
    chainId: 97,
    name: "BNB Testnet",
    loanToken: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
    collateralToken: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8",
    chainlinkFeed: "0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e",
    market: "0xb0D4240173f09B7A5c5F4Ad0329C158a0213827f",
    vault: "0x7429567F2355Bd98B84cB3d1408D7b6cc2d39dBA",
    factory: "0x0000000000000000000000000000000000000000",
    timelock: "0x0000000000000000000000000000000000000000",
  },
  8453: {
    chainId: 8453,
    name: "Base",
    loanToken: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // USDC
    collateralToken: "0x4200000000000000000000000000000000000006", // WETH
    chainlinkFeed: "0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70", // ETH/USD
    market: "0x0000000000000000000000000000000000000000",
    vault: "0x0000000000000000000000000000000000000000",
    factory: "0x0000000000000000000000000000000000000000",
    timelock: "0x0000000000000000000000000000000000000000",
  },
};

export function getAddresses(chainId: number): ChainAddresses | undefined {
  return ADDRESS_BOOK[chainId];
}
