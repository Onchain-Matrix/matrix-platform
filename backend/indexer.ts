/**
 * Simple event indexer for MatrixMarket.
 * Polls recent blocks and logs Supply, Borrow, Repay, Liquidate, InterestAccrued events.
 * Decodes args for better visibility. In production, replace with The Graph or dedicated indexer.
 *
 * Usage: npx ts-node backend/indexer.ts
 */

import { createPublicClient, http, parseAbiItem } from "viem";
import { sepolia } from "viem/chains";

const MARKET = "0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804" as const;
const RPC = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";

const client = createPublicClient({
  chain: sepolia,
  transport: http(RPC),
});

const events = [
  parseAbiItem("event Supply(address indexed user, uint256 assets)"),
  parseAbiItem("event Borrow(address indexed user, uint256 assets)"),
  parseAbiItem("event Repay(address indexed user, uint256 assets)"),
  parseAbiItem("event Liquidate(address indexed liquidator, address indexed borrower, uint256 repaid, uint256 seized)"),
  parseAbiItem("event InterestAccrued(uint256 interest, uint256 newSupplyIndex, uint256 newBorrowIndex)"),
  parseAbiItem("event CapsUpdated(uint256 supplyCap, uint256 borrowCap)"),
];

async function index() {
  const latest = await client.getBlockNumber();
  const from = latest - 10000n;

  for (const event of events) {
    try {
      const logs = await client.getLogs({
        address: MARKET,
        event,
        fromBlock: from,
        toBlock: latest,
      });
      console.log(`\n=== ${event.name} (${logs.length} events) ===`);
      for (const log of logs) {
        console.log({
          block: log.blockNumber.toString(),
          tx: log.transactionHash,
          args: log.args,
        });
      }
    } catch (e) {
      console.log(`Skipped ${event.name}: ${e}`);
    }
  }
}

index().catch(console.error);
