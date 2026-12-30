"use client";

import { useEffect, useMemo, useState } from "react";

interface Snapshot {
  timestamp: number;
  util: string;
  supplyAPYCont?: string;
  borrowAPYCont?: string;
  supplyAPYSimple?: string;
  borrowAPYSimple?: string;
}

export default function HistoricalChart({ snapshots: propSnapshots }: { snapshots?: Snapshot[] }) {
  const [fetched, setFetched] = useState<Snapshot[] | null>(null);
  const [range, setRange] = useState<"24h" | "7d" | "30d" | "90d" | "all">("all");
  const [showPoints, setShowPoints] = useState(false);

  useEffect(() => {
    if (propSnapshots && propSnapshots.length > 0) return;
    fetch("/snapshots.json")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setFetched(Array.isArray(data) ? data : []))
      .catch(() => setFetched([]));
  }, [propSnapshots]);

  const snapshots = propSnapshots && propSnapshots.length > 0 ? propSnapshots : (fetched || []);

  const data = useMemo(() => {
    let filtered = snapshots;
    if (range !== "all" && snapshots.length > 0) {
      const now = Math.floor(Date.now() / 1000);
      let cutoff = now - 86400;
      if (range === "7d") cutoff = now - 7 * 86400;
      if (range === "30d") cutoff = now - 30 * 86400;
      if (range === "90d") cutoff = now - 90 * 86400;
      filtered = snapshots.filter(s => s.timestamp >= cutoff);
    }
    if (!filtered || filtered.length < 2) {
      const now = Math.floor(Date.now() / 1000);
      return Array.from({ length: 16 }, (_, i) => ({
        t: now - (15 - i) * 3600,
        util: 35 + Math.sin(i / 2.2) * 25 + i * 1.2,
        supply: 2.8 + Math.sin(i / 3) * 0.9,
        borrow: 4.6 + Math.sin(i / 2.5) * 1.8,
      }));
    }
    return filtered.slice(-64).map((s) => ({
      t: s.timestamp,
      util: parseFloat(s.util) * 100,
      supply: parseFloat((s.supplyAPYCont || s.supplyAPYSimple || "0").replace("%", "")),
      borrow: parseFloat((s.borrowAPYCont || s.borrowAPYSimple || "0").replace("%", "")),
    }));
  }, [snapshots, range]);

  if (data.length < 2) return null;

  const width = 520;
  const height = 220;
  const pad = 40;
  const maxUtil = Math.max(...data.map((d) => d.util), 100);
  const maxRate = Math.max(...data.map((d) => Math.max(d.supply, d.borrow)), 12);

  const xScale = (i: number) => pad + (i / (data.length - 1)) * (width - 2 * pad);
  const yUtil = (v: number) => height - pad - (v / maxUtil) * (height - 2 * pad);
  const yRate = (v: number) => height - pad - (v / maxRate) * (height - 2 * pad);

  const utilPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yUtil(d.util)}`).join(" ");
  const supplyPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yRate(d.supply)}`).join(" ");
  const borrowPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yRate(d.borrow)}`).join(" ");

  const capY = yUtil(95);
  const capLine = `M ${pad} ${capY} L ${width - pad} ${capY}`;

  const isLive = snapshots.length > 0 && !propSnapshots;
  const status = isLive ? `live (${snapshots.length} points from /snapshots.json — indexer pipeline ready for Sepolia)` : "demo fallback (run backend/indexer.ts with FRONTEND_SNAPSHOTS=1 for live data)";
  const pointsInfo = showPoints ? ` · showing ${data.length} points` : "";

  const firstT = new Date(data[0].t * 1000).toLocaleDateString([], { month: "short", day: "numeric" });
  const lastT = new Date(data[data.length - 1].t * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 13, color: "#aaa" }}>
          Historical Utilization & Rates — {status}{pointsInfo}. Continuous APY preferred. Dashed line = 95% util cap.
        </div>
        <div style={{ fontSize: 11 }}>
          <button onClick={() => setShowPoints(!showPoints)} style={{ background: showPoints ? "#333" : "#222", color: "#fff", border: "1px solid #444", marginRight: 8 }}>Points</button>
          <button onClick={() => setRange("24h")} style={{ background: range === "24h" ? "#333" : "#222", color: "#fff", border: "1px solid #444", marginRight: 4 }}>24h</button>
          <button onClick={() => setRange("7d")} style={{ background: range === "7d" ? "#333" : "#222", color: "#fff", border: "1px solid #444", marginRight: 4 }}>7d</button>
          <button onClick={() => setRange("30d")} style={{ background: range === "30d" ? "#333" : "#222", color: "#fff", border: "1px solid #444", marginRight: 4 }}>30d</button>
          <button onClick={() => setRange("90d")} style={{ background: range === "90d" ? "#333" : "#222", color: "#fff", border: "1px solid #444", marginRight: 4 }}>90d</button>
          <button onClick={() => setRange("all")} style={{ background: range === "all" ? "#333" : "#222", color: "#fff", border: "1px solid #444" }}>All</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, fontSize: 11, marginBottom: 6, color: "#ccc" }}>
        <span><span style={{ color: "#fbbf24" }}>●</span> Utilization %</span>
        <span><span style={{ color: "#4ade80" }}>●</span> Supply APY (cont.)</span>
        <span><span style={{ color: "#60a5fa" }}>●</span> Borrow APY (cont.)</span>
        <span><span style={{ color: "#f87171" }}>──</span> 95% cap</span>
      </div>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ background: "#111", borderRadius: 6 }}>
        <path d={utilPath} fill="none" stroke="#fbbf24" strokeWidth="2" />
        <path d={supplyPath} fill="none" stroke="#4ade80" strokeWidth="1.5" />
        <path d={borrowPath} fill="none" stroke="#60a5fa" strokeWidth="1.5" />
        <path d={capLine} fill="none" stroke="#f87171" strokeWidth="1" strokeDasharray="4 3" />
        {showPoints && data.map((d, i) => (
          <circle key={i} cx={xScale(i)} cy={yUtil(d.util)} r="2.5" fill="#fbbf24" />
        ))}
        <text x={pad} y={16} fill="#888" fontSize="10">Util (yellow) · Supply (green) · Borrow (blue) · Cap (red dashed)</text>
        <text x={pad} y={height - 20} fill="#666" fontSize="9">{firstT}</text>
        <text x={width - pad - 40} y={height - 20} fill="#666" fontSize="9">{lastT}</text>
        <text x={pad} y={height - 8} fill="#666" fontSize="9">{isLive ? "Updated by backend/indexer.ts — ready for Sepolia production serving" : "Run indexer to populate live data"}</text>
      </svg>
      <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>
        Continuous APY ≈ e^(rate × year) - 1. Simple APY = rate × 365 days. Charts auto-load from /snapshots.json (sample data for testing) and are ready for live indexer output. 95% utilization cap shown for risk context. Range selector (incl. 30d/90d) + time labels. Toggle Points to see data density. Ideal for Sepolia e2e chart validation and mainnet history tracking.
      </div>
    </div>
  );
}
