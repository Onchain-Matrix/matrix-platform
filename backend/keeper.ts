/**
 * Keeper script for MatrixMarket.
 * Scans recent borrowers and liquidates any position with health factor < 1.
 * Run periodically (cron or Chainlink Automation later).
 *
 * Usage: PRIVATE_KEY=0x... npx ts-node backend/keeper.ts
 */

import { createPublicClient, createWalletClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

const MARKET = "0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804" as const;
const RPC = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
const KEY = process.env.PRIVATE_KEY as `0x${string}` | undefined;

if (!KEY) {
  console.error("Set PRIVATE_KEY env var");
  process.exit(1);
}

const account = privateKeyToAccount(KEY);

const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(RPC),
});

const walletClient = createWalletClient({
  account,
  chain: sepolia,
  transport: http(RPC),
});

const abi = parseAbi([
  "function healthFactor(address user) view returns (uint256)",
  "function liquidate(address borrower, uint256 repayAssets)",
  "function userBorrowAssets(address user) view returns (uint256)",
]);

async function checkAndLiquidate(borrower: `0x${string}`) {
  const hf = await publicClient.readContract({
    address: MARKET,
    abi,
    functionName: "healthFactor",
    args: [borrower],
  });

  if (hf < 1e18n) {
    const debt = await publicClient.readContract({
      address: MARKET,
      abi,
      functionName: "userBorrowAssets",
      args: [borrower],
    });
    const toRepay = debt / 2n; // 50% close factor
    if (toRepay > 0n) {
      console.log(`Liquidating ${borrower}, HF=${hf}, repay=${toRepay}`);
      const hash = await walletClient.writeContract({
        address: MARKET,
        abi,
        functionName: "liquidate",
        args: [borrower, toRepay],
      });
      console.log("Tx:", hash);
    }
  } else {
    console.log(`${borrower} healthy (HF=${hf})`);
  }
}

// Example: replace with real borrower addresses from the indexer
const borrowers: `0x${string}`[] = [];

async function run() {
  for (const b of borrowers) {
    await checkAndLiquidate(b);
  }
  if (borrowers.length === 0) {
    console.log("No borrowers to check. Populate the list from the indexer.");
  }
}

run().catch(console.error);
