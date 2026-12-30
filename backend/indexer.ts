/**
 * Event indexer for MatrixMarket (supports multiple markets).
 * Polls recent blocks and logs key events with decoded args.
 * Persists events to events.json for simple history.
 * Now includes real block timestamps, market snapshot with APYs (simple + continuous),
 * multi-chain support, and periodic market snapshots to snapshots.json for historical rate/utilization charts.
 *
 * Also writes frontend-compatible snapshots to frontend/public/snapshots.json (last N points, normalized)
 * so HistoricalChart can immediately consume live data after copy or serving.
 *
 * Usage: npx ts-node backend/indexer.ts
 * Set MARKETS env var as comma-separated addresses, or uses default Sepolia market.
 * Set CHAIN_ID or RPC_URL for other chains (default Sepolia).
 * Set FRONTEND_SNAPSHOTS=1 to also overwrite frontend/public/snapshots.json.
 *
 * Extended with IsolationModeSet, EModeCategorySet, UserEModeSet for category e-mode and isolation tracking.
 */

import { createPublicClient, http, parseAbiItem, formatUnits } from "viem";
import { sepolia, mainnet, bsc, base } from "viem/chains";
import * as fs from "fs";
import * as path from "path";

const DEFAULT_MARKET = "0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804" as const;
const MARKETS_ENV = process.env.MARKETS || DEFAULT_MARKET;
const MARKETS = MARKETS_ENV.split(",").map(m => m.trim() as `0x${string}`);
const CHAIN_ID = Number(process.env.CHAIN_ID || "11155111");
const RPC = process.env.RPC_URL || process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
const EVENTS_FILE = "events.json";
const SNAPSHOTS_FILE = "snapshots.json";
const FRONTEND_SNAPSHOTS = process.env.FRONTEND_SNAPSHOTS === "1";
const FRONTEND_PATH = path.join("..", "frontend", "public", "snapshots.json");

const chainMap: Record<number, any> = {
  1: mainnet,
  56: bsc,
  8453: base,
  11155111: sepolia,
};
const chain = chainMap[CHAIN_ID] || sepolia;

const client = createPublicClient({
  chain,
  transport: http(RPC),
});

// Event signatures matching MatrixMarketUpgradeable
const events = [
  parseAbiItem("event Supply(address indexed user, uint256 assets, uint256 shares)"),
  parseAbiItem("event Withdraw(address indexed user, uint256 assets, uint256 shares)"),
  parseAbiItem("event Borrow(address indexed user, uint256 assets, uint256 shares)"),
  parseAbiItem("event Repay(address indexed user, uint256 assets, uint256 shares)"),
  parseAbiItem("event SupplyCollateral(address indexed user, uint256 amount)"),
  parseAbiItem("event WithdrawCollateral(address indexed user, uint256 amount)"),
  parseAbiItem("event Liquidate(address indexed liquidator, address indexed borrower, uint256 repayAssets, uint256 seized)"),
  parseAbiItem("event FlashLoan(address indexed receiver, uint256 amount, uint256 premium)"),
  parseAbiItem("event InterestAccrued(uint256 supplyIndex, uint256 borrowIndex)"),
  parseAbiItem("event CapsUpdated(uint256 supplyCap, uint256 borrowCap)"),
  parseAbiItem("event DebtCeilingUpdated(uint256 ceiling)"),
  parseAbiItem("event PausedUpdated(bool paused)"),
  parseAbiItem("event LiquidationIncentiveUpdated(uint256 incentive)"),
  parseAbiItem("event ReservesWithdrawn(address indexed to, uint256 amount)"),
  parseAbiItem("event EModeSet(uint256 lltv)"),
  parseAbiItem("event ReserveFactorSet(uint256 rf)"),
  parseAbiItem("event IsolationModeSet(bool enabled)"),
  parseAbiItem("event EModeCategorySet(uint8 indexed id, uint256 lltv, string label)"),
  parseAbiItem("event UserEModeSet(address indexed user, uint8 categoryId)"),
];

const snapshotAbi = parseAbiItem("function getMarketSnapshot() view returns (uint256 supplyAssets, uint256 borrowAssets, uint256 util, uint256 availLiq, uint256 borrowRate, uint256 supplyRate, uint256 price, uint256 supplyCap_, uint256 borrowCap_)");

const SECONDS_PER_YEAR = 365 * 86400;

function toSimpleAPY(ratePerSecond: bigint): string {
  const apy = Number(formatUnits(ratePerSecond, 18)) * SECONDS_PER_YEAR * 100;
  return apy.toFixed(2);
}

function toContinuousAPY(ratePerSecond: bigint): string {
  const rate = Number(formatUnits(ratePerSecond, 18));
  const apy = (Math.exp(rate * SECONDS_PER_YEAR) - 1) * 100;
  return apy.toFixed(2);
}

function formatArg(key: string, value: any): string {
  if (typeof value === "bigint") {
    if (key.includes("Index") || key.includes("Rate") || key.includes("Factor") || key.includes("util") || key.includes("price") || key.includes("lltv") || key.includes("rf")) {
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

function loadSnapshots(): any[] {
  try {
    if (fs.existsSync(SNAPSHOTS_FILE)) {
      return JSON.parse(fs.readFileSync(SNAPSHOTS_FILE, "utf8"));
    }
  } catch (e) {}
  return [];
}

function saveSnapshots(snaps: any[]) {
  fs.writeFileSync(SNAPSHOTS_FILE, JSON.stringify(snaps, null, 2));
  if (FRONTEND_SNAPSHOTS) {
    // Write last 200 points, normalized for HistoricalChart (no market filter for simplicity; chart takes all)
    const recent = snaps.slice(-200).map(s => ({
      timestamp: s.timestamp,
      util: s.util,
      supplyAPYCont: s.supplyAPYCont,
      borrowAPYCont: s.borrowAPYCont,
      supplyAPYSimple: s.supplyAPYSimple,
      borrowAPYSimple: s.borrowAPYSimple,
      market: s.market,
    }));
    try {
      fs.writeFileSync(FRONTEND_PATH, JSON.stringify(recent, null, 2));
      console.log(`Frontend snapshots written to ${FRONTEND_PATH}`);
    } catch (e) {
      console.log("Could not write frontend snapshots (path may not exist)");
    }
  }
}

async function getBlockTimestamp(blockNumber: bigint): Promise<number> {
  try {
    const block = await client.getBlock({ blockNumber });
    return Number(block.timestamp);
  } catch {
    return Math.floor(Date.now() / 1000);
  }
}

async function indexMarket(market: `0x${string}`) {
  const latest = await client.getBlockNumber();
  const from = latest - 20000n;

  console.log(`\n========== Market ${market} (chain ${CHAIN_ID}) ==========`);

  // Snapshot for risk metrics with APYs + persist for history
  try {
    const snap = await client.readContract({
      address: market,
      abi: [snapshotAbi],
      functionName: "getMarketSnapshot",
    });
    const borrowRate = snap[4];
    const supplyRate = snap[5];
    const snapshotEntry = {
      market,
      chainId: CHAIN_ID,
      timestamp: Math.floor(Date.now() / 1000),
      block: latest.toString(),
      supply: formatUnits(snap[0], 18),
      borrow: formatUnits(snap[1], 18),
      util: Number(formatUnits(snap[2], 18)).toFixed(4),
      highUtilWarning: Number(formatUnits(snap[2], 18)) > 0.8,
      availLiq: formatUnits(snap[3], 18),
      borrowAPYSimple: toSimpleAPY(borrowRate) + "%",
      supplyAPYSimple: toSimpleAPY(supplyRate) + "%",
      borrowAPYCont: toContinuousAPY(borrowRate) + "%",
      supplyAPYCont: toContinuousAPY(supplyRate) + "%",
      price: formatUnits(snap[6], 18),
    };
    console.log("Market Snapshot:", snapshotEntry);

    const snaps = loadSnapshots();
    snaps.push(snapshotEntry);
    // Keep last 1000
    if (snaps.length > 1000) snaps.splice(0, snaps.length - 1000);
    saveSnapshots(snaps);
  } catch (e) {
    console.log("Snapshot not available on this market version");
  }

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
        const timestamp = await getBlockTimestamp(log.blockNumber);
        const entry = {
          market,
          chainId: CHAIN_ID,
          event: event.name,
          block: log.blockNumber.toString(),
          timestamp,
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
  console.log(`Indexing ${MARKETS.length} market(s) on chain ${CHAIN_ID} from block -20000...`);
  for (const market of MARKETS) {
    await indexMarket(market);
  }
  console.log(`Events persisted to ${EVENTS_FILE}`);
  console.log(`Snapshots persisted to ${SNAPSHOTS_FILE}`);
  if (FRONTEND_SNAPSHOTS) {
    console.log("Frontend public/snapshots.json updated for immediate chart testing.");
  }
}

index().catch(console.error);
