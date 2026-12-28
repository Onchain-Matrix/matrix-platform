/**
 * Event indexer for MatrixMarket (supports multiple markets).
 * Polls recent blocks and logs key events with decoded args.
 * Persists events to events.json for simple history.
 *
 * Usage: npx ts-node backend/indexer.ts
 * Set MARKETS env var as comma-separated addresses, or uses default Sepolia market.
 */

import { createPublicClient, http, parseAbiItem, formatUnits } from "viem";
import { sepolia } from "viem/chains";
import * as fs from "fs";

const DEFAULT_MARKET = "0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804" as const;
const MARKETS_ENV = process.env.MARKETS || DEFAULT_MARKET;
const MARKETS = MARKETS_ENV.split(",").map(m => m.trim() as `0x${string}`);
const RPC = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
const EVENTS_FILE = "events.json";

const client = createPublicClient({
  chain: sepolia,
  transport: http(RPC),
});

const events = [
  parseAbiItem("event Supply(address indexed user, uint256 assets)"),
  parseAbiItem("event Withdraw(address indexed user, uint256 assets)"),
  parseAbiItem("event Borrow(address indexed user, uint256 assets)"),
  parseAbiItem("event Repay(address indexed user, uint256 assets)"),
  parseAbiItem("event CollateralSupplied(address indexed user, uint256 amount)"),
  parseAbiItem("event CollateralWithdrawn(address indexed user, uint256 amount)"),
  parseAbiItem("event Liquidate(address indexed liquidator, address indexed borrower, uint256 repaid, uint256 seized)"),
  parseAbiItem("event InterestAccrued(uint256 interest, uint256 newSupplyIndex, uint256 newBorrowIndex)"),
  parseAbiItem("event CapsUpdated(uint256 supplyCap, uint256 borrowCap)"),
  parseAbiItem("event ReserveFactorUpdated(uint256 reserveFactor)"),
];

function formatArg(key: string, value: any): string {
  if (typeof value === "bigint") {
    if (key.includes("Index") || key.includes("Rate") || key.includes("Factor")) {
      return Number(formatUnits(value, 18)).toFixed(6);
    }
    return formatUnits(value, 18);
  }
  return String(value);
}

function loadExistingEvents(): any[] {
  try {
    if (fs.existsSync(EVENTS_FILE)) {
      return JSON.parse(fs.readFileSync(EVENTS_FILE, "utf8"));
    }
  } catch (e) {}
  return [];
}

function saveEvents(events: any[]) {
  fs.writeFileSync(EVENTS_FILE, JSON.stringify(events, null, 2));
}

async function indexMarket(market: `0x${string}`) {
  const latest = await client.getBlockNumber();
  const from = latest - 20000n;

  console.log(`\n========== Market ${market} ==========`);

  const allEvents = loadExistingEvents();
  const seen = new Set(allEvents.map(e => e.tx + e.event));

  for (const event of events) {
    try {
      const logs = await client.getLogs({
        address: market,
        event,
        fromBlock: from,
        toBlock: latest,
      });
      if (logs.length === 0) continue;

      console.log(`\n--- ${event.name} (${logs.length} events) ---`);
      for (const log of logs) {
        const args: Record<string, string> = {};
        for (const [k, v] of Object.entries(log.args || {})) {
          args[k] = formatArg(k, v);
        }
        const entry = {
          market,
          event: event.name,
          block: log.blockNumber.toString(),
          tx: log.transactionHash,
          args,
        };
        const key = entry.tx + entry.event;
        if (!seen.has(key)) {
          allEvents.push(entry);
          seen.add(key);
        }
        console.log(entry);
      }
    } catch (e) {
      // Event may not exist on this market version
    }
  }
  saveEvents(allEvents);
}

async function index() {
  console.log(`Indexing ${MARKETS.length} market(s) from block -20000...`);
  for (const market of MARKETS) {
    await indexMarket(market);
  }
  console.log(`Events persisted to ${EVENTS_FILE}`);
}

index().catch(console.error);
