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

  useEffect(() => {
    if (propSnapshots && propSnapshots.length > 0) return;
    fetch("/snapshots.json")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setFetched(Array.isArray(data) ? data : []))
      .catch(() => setFetched([]));
  }, [propSnapshots]);

  const snapshots = propSnapshots && propSnapshots.length > 0 ? propSnapshots : (fetched || []);

  const data = useMemo(() => {
    if (!snapshots || snapshots.length === 0) {
      // Demo data when no real snapshots yet
      const now = Math.floor(Date.now() / 1000);
      return Array.from({ length: 12 }, (_, i) => ({
        t: now - (11 - i) * 3600,
        util: 40 + Math.sin(i / 2) * 20 + i * 1.5,
        supply: 3.2 + Math.sin(i / 3) * 0.8,
        borrow: 5.1 + Math.sin(i / 2.5) * 1.5,
      }));
    }
    return snapshots.slice(-24).map((s) => ({
      t: s.timestamp,
      util: parseFloat(s.util) * 100,
      supply: parseFloat((s.supplyAPYCont || s.supplyAPYSimple || "0").replace("%", "")),
      borrow: parseFloat((s.borrowAPYCont || s.borrowAPYSimple || "0").replace("%", "")),
    }));
  }, [snapshots]);

  if (data.length < 2) return null;

  const width = 480;
  const height = 180;
  const pad = 30;
  const maxUtil = Math.max(...data.map((d) => d.util), 100);
  const maxRate = Math.max(...data.map((d) => Math.max(d.supply, d.borrow)), 10);

  const xScale = (i: number) => pad + (i / (data.length - 1)) * (width - 2 * pad);
  const yUtil = (v: number) => height - pad - (v / maxUtil) * (height - 2 * pad);
  const yRate = (v: number) => height - pad - (v / maxRate) * (height - 2 * pad);

  const utilPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yUtil(d.util)}`).join(" ");
  const supplyPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yRate(d.supply)}`).join(" ");
  const borrowPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yRate(d.borrow)}`).join(" ");

  const isLive = snapshots.length > 0 && !propSnapshots;
  const status = isLive ? "live (from /snapshots.json)" : "demo (replace via indexer)";

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 13, marginBottom: 8, color: "#aaa" }}>
        Historical Utilization & Rates — {status}. Continuous APY preferred for display.
      </div>
      <div style={{ display: "flex", gap: 16, fontSize: 11, marginBottom: 6, color: "#ccc" }}>
        <span><span style={{ color: "#fbbf24" }}>●</span> Utilization %</span>
        <span><span style={{ color: "#4ade80" }}>●</span> Supply APY (cont.)</span>
        <span><span style={{ color: "#60a5fa" }}>●</span> Borrow APY (cont.)</span>
      </div>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ background: "#111", borderRadius: 6 }}>
        <path d={utilPath} fill="none" stroke="#fbbf24" strokeWidth="2" />
        <path d={supplyPath} fill="none" stroke="#4ade80" strokeWidth="1.5" />
        <path d={borrowPath} fill="none" stroke="#60a5fa" strokeWidth="1.5" />
        <text x={pad} y={16} fill="#888" fontSize="10">Util (yellow) · Supply (green) · Borrow (blue)</text>
        <text x={pad} y={height - 8} fill="#666" fontSize="9">{isLive ? "Updated by backend/indexer.ts — ready for production serving" : "Run indexer to populate live data"}</text>
      </svg>
      <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>
        Continuous APY ≈ e^(rate × year) - 1. Simple APY = rate × 365 days. Charts auto-load from /snapshots.json (demo data labeled) and are ready for live indexer output.
      </div>
    </div>
  );
}
