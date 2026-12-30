"use client";

import { useAccount, useChainId, useReadContract } from "wagmi";
import { ADDRESS_BOOK } from "../config/addresses";
import { MATRIX_MARKET_ABI, MATRIX_FACTORY_ABI } from "../config/contracts";

export default function MarketsView() {
  const chainId = useChainId();
  const { address } = useAccount();
  const book = ADDRESS_BOOK[chainId];
  const factory = book?.factory;

  const { data: markets } = useReadContract({
    address: factory,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getDeployedMarkets",
    query: { enabled: !!factory && factory !== "0x0000000000000000000000000000000000000000" },
  });

  const { data: aggregateReserves } = useReadContract({
    address: factory,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getAggregateReserves",
    query: { enabled: !!factory && factory !== "0x0000000000000000000000000000000000000000" },
  });

  const { data: aggregateLiq } = useReadContract({
    address: factory,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getAggregateAvailableLiquidity",
    query: { enabled: !!factory && factory !== "0x0000000000000000000000000000000000000000" },
  });

  const { data: isolationCount } = useReadContract({
    address: factory,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getIsolationMarketCount",
    query: { enabled: !!factory && factory !== "0x0000000000000000000000000000000000000000" },
  });

  const marketList = (markets as `0x${string}`[]) || [];

  const fmt = (v?: bigint) => (v ? (Number(v) / 1e18).toFixed(2) : "—");

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: "0 auto" }}>
      <h2 style={{ marginBottom: 8 }}>Multi-Market Risk Dashboard</h2>
      <p style={{ color: "#888", fontSize: 14, marginBottom: 16 }}>
        Isolated markets via MatrixFactory. Aggregate protocol risk indicators for Sepolia e2e and mainnet readiness.
        Utilization bars, high-util warnings, isolation status, and e-mode category notes for correlated asset efficiency.
        Factory exposes getAllMarketsRiskOverview and getIsolationMarketCount for richer heatmaps.
        Isolation markets recommended for new or RWA collateral (debt ceiling as isolation limit).
      </p>

      {factory && factory !== "0x0000000000000000000000000000000000000000" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24, padding: 16, background: "#111", borderRadius: 12 }}>
          <div>
            <div style={{ color: "#888", fontSize: 12 }}>Markets</div>
            <div style={{ fontSize: 20, fontWeight: 600 }}>{marketList.length}</div>
          </div>
          <div>
            <div style={{ color: "#888", fontSize: 12 }}>Aggregate Reserves</div>
            <div style={{ fontSize: 20, fontWeight: 600 }}>{fmt(aggregateReserves as bigint)}</div>
          </div>
          <div>
            <div style={{ color: "#888", fontSize: 12 }}>Aggregate Liquidity</div>
            <div style={{ fontSize: 20, fontWeight: 600 }}>{fmt(aggregateLiq as bigint)}</div>
          </div>
          <div>
            <div style={{ color: "#888", fontSize: 12 }}>Isolation Markets</div>
            <div style={{ fontSize: 20, fontWeight: 600, color: "#60a5fa" }}>{isolationCount?.toString() || "0"}</div>
          </div>
        </div>
      )}

      {marketList.length === 0 ? (
        <div style={{ padding: 32, border: "1px dashed #333", borderRadius: 12, textAlign: "center", color: "#666" }}>
          No markets discovered. Deploy via factory (DeploySepoliaTest.s.sol) or update address book.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {marketList.map((m) => (
            <MarketCard key={m} market={m} />
          ))}
        </div>
      )}
      {book?.market && book.market !== "0x0000000000000000000000000000000000000000" && marketList.length === 0 && (
        <MarketCard market={book.market} />
      )}
    </div>
  );
}

function MarketCard({ market }: { market: `0x${string}` }) {
  const { data: details } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getMarketDetails",
  });
  const { data: symbols } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getSymbols",
  });
  const { data: util } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getUtilization",
  });
  const { data: reserves } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "protocolReserves",
  });
  const { data: available } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "availableLiquidity",
  });
  const { data: eMode } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "eModeEnabled",
  });
  const { data: isolation } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "isolationMode",
  });
  const { data: availableCeiling } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "availableUnderDebtCeiling",
  });

  const d = details as any;
  const s = symbols as [string, string] | undefined;

  const fmt = (v?: bigint) => (v ? (Number(v) / 1e18).toFixed(2) : "—");
  const utilPct = util ? (Number(util) / 1e16).toFixed(1) : "0";
  const utilNum = util ? Number(util) / 1e18 : 0;
  const highUtil = utilNum > 0.8;
  const barColor = utilNum > 0.85 ? "#ef4444" : utilNum > 0.6 ? "#fbbf24" : "#4ade80";
  const cardBorder = highUtil ? "1px solid #fbbf24" : isolation ? "1px solid #60a5fa" : "1px solid #222";

  return (
    <div style={{ border: cardBorder, borderRadius: 12, padding: 16, background: "#0a0a0a" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>{s ? `${s[0]} / ${s[1]}` : market.slice(0, 10) + "..."}</strong>
        <span style={{ fontSize: 12, color: eMode ? "#4ade80" : "#888" }}>
          {eMode ? "E-Mode" : "Standard"} · {isolation ? "Isolation" : "Open"} · Categories · {market.slice(0, 6)}...{market.slice(-4)}
        </span>
      </div>
      <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 4 }}>Utilization {utilPct}%</div>
        <div style={{ height: 8, background: "#222", borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${Math.min(utilNum * 100, 100)}%`, height: "100%", background: barColor }} />
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginTop: 12, fontSize: 13 }}>
        <div><div style={{ color: "#888" }}>Supply</div><div>{fmt(d?.[0])}</div></div>
        <div><div style={{ color: "#888" }}>Borrow</div><div>{fmt(d?.[1])}</div></div>
        <div><div style={{ color: highUtil ? "#fbbf24" : "#888" }}>Util</div><div style={{ color: highUtil ? "#fbbf24" : "inherit" }}>{utilPct}%</div></div>
        <div><div style={{ color: "#888" }}>LLTV</div><div>{d ? (Number(d[3] || d?.[5] || 0n) / 1e16).toFixed(0) + "%" : "—"}</div></div>
        <div><div style={{ color: "#888" }}>Reserves</div><div>{fmt(reserves as bigint)}</div></div>
        <div><div style={{ color: "#888" }}>Available</div><div>{fmt(available as bigint)}</div></div>
        <div><div style={{ color: "#888" }}>RF</div><div>{d ? (Number(d[7] || 0n) / 1e16).toFixed(1) + "%" : "—"}</div></div>
        <div><div style={{ color: "#888" }}>Debt Ceiling Avail</div><div>{availableCeiling ? (availableCeiling === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? "∞" : fmt(availableCeiling as bigint)) : "—"}</div></div>
      </div>
      {highUtil && <div style={{ marginTop: 8, fontSize: 12, color: "#fbbf24" }}>High utilization — limited available borrow. Consider e-mode categories for correlated efficiency. Soft 95% util cap on available borrow.</div>}
      {isolation && <div style={{ marginTop: 4, fontSize: 12, color: "#60a5fa" }}>Isolation mode active — debt ceiling is the isolation limit. Suitable for new or RWA collateral. Use factory.setMarketIsolationMode for ops.</div>}
      {!isolation && <div style={{ marginTop: 4, fontSize: 12, color: "#666" }}>Open market — use setIsolationMode via factory for debt ceiling isolation on new collateral.</div>}
    </div>
  );
}
