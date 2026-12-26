/**
 * Simple event indexer for MatrixMarket.
 * Polls recent blocks and logs Supply, Borrow, Repay, Liquidate events.
 * In production, replace with The Graph or a dedicated indexer service.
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
];

async function index() {
  const latest = await client.getBlockNumber();
  const from = latest - 5000n;

  for (const event of events) {
    const logs = await client.getLogs({
      address: MARKET,
      event,
      fromBlock: from,
      toBlock: latest,
    });
    console.log(`Found ${logs.length} ${event.name} events`);
    for (const log of logs) {
      console.log({
        type: event.name,
        block: log.blockNumber,
        tx: log.transactionHash,
        args: log.args,
      });
    }
  }
}

index().catch(console.error);
