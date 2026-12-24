"use client";

import { useState } from "react";

const SIZES = [
  { label: "$100k", value: 100_000 },
  { label: "$500k", value: 500_000 },
  { label: "$10M", value: 10_000_000 },
];

// Illustrative basket based on real venues and typical fee ranges for tokenized stock LPs.
// Real vault follows open policy: only names that pass depth/price gates on the deposit chain.
const SIM_BASKET = [
  { name: "NVDAB / USDT", chain: "BNB Chain", venue: "PancakeSwap V3", allocation: 20, lpApr: 18.5 },
  { name: "TSLAB / USDT", chain: "BNB Chain", venue: "PancakeSwap V3", allocation: 15, lpApr: 16.2 },
  { name: "NVDAon / USDC", chain: "Ethereum", venue: "Uniswap V4", allocation: 18, lpApr: 12.4 },
  { name: "TSLAon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 12, lpApr: 10.8 },
  { name: "NVDAx / USDC", chain: "Solana", venue: "Raydium CLMM", allocation: 15, lpApr: 14.1 },
  { name: "PAXG / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 10, lpApr: 7.6 },
  { name: "Idle cash", chain: "—", venue: "—", allocation: 10, lpApr: 0 },
];

export default function BasketView() {
  const [size, setSize] = useState(500_000);

  const weightedApr = SIM_BASKET.reduce((sum, a) => sum + (a.allocation / 100) * a.lpApr, 0);
  const annualFees = size * (weightedApr / 100);

  return (
    <div>
      <div className="section-header">
        <h2>RWA Basket · Allocation Policy</h2>
        <p>Tokenized stocks, commodities, and metals that pass depth and price gates on the deposit chain. Yield is the trading fee. Principal is the goal.</p>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <h3>How Allocation Works</h3>
        <ul style={{ marginTop: 12, paddingLeft: 20, lineHeight: 1.7, color: "#ccc" }}>
          <li>Chain is fixed by where the stablecoin was deposited. No bridging.</li>
          <li>USDC vault uses USDC pairs only. USDT vault uses USDT pairs only.</li>
          <li>Any tokenized stock, commodity, or metal whose book on this chain passes the depth and price gates is eligible. Not a fixed blue-chip list.</li>
          <li>The deepest real book on that chain that still passes the gates is selected (Uniswap, PancakeSwap, Raydium, Meteora, etc.). Brand is not a reason.</li>
          <li>Size is drawdown target times the 8% pool cap. Never the whole vault. Never fixed weights.</li>
          <li>Actions: add (one bite), trim, harvest (bank the gain), close, or hold. Idle cash stays idle if no book passes.</li>
          <li>No yield chase. A thin book with a high printed rate is closed.</li>
        </ul>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Simulation — Example Basket Across LP Platforms</h3>
        <p style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>
          Illustrative only. Real vault does not use fixed weights. Fee APRs are typical ranges from tokenized stock pools on PancakeSwap, Uniswap, Raydium, and Meteora. Actual fees vary with volume.
        </p>

        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          {SIZES.map((s) => (
            <button
              key={s.value}
              onClick={() => setSize(s.value)}
              style={{
                padding: "8px 16px",
                background: size === s.value ? "#6366f1" : "#222",
                color: "#fff",
                border: "1px solid #333",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div style={{ marginTop: 20, fontSize: 18 }}>
          Weighted projected fee APR: <span style={{ color: "#4ade80", fontWeight: 600 }}>{weightedApr.toFixed(1)}%</span><br />
          On <strong>{SIZES.find((s) => s.value === size)?.label}</strong>: ~<span style={{ color: "#4ade80", fontWeight: 600 }}>${annualFees.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span> per year in trading fees
        </div>

        <div className="table" style={{ marginTop: 20 }}>
          <div className="table-header">
            <span>Asset / Pair</span>
            <span>Chain</span>
            <span>Venue</span>
            <span>Alloc.</span>
            <span>LP Fee APR</span>
            <span>Annual Fees</span>
          </div>
          {SIM_BASKET.map((a) => {
            const portion = (a.allocation / 100) * size;
            const fees = portion * (a.lpApr / 100);
            return (
              <div className="table-row" key={a.name}>
                <span>{a.name}</span>
                <span>{a.chain}</span>
                <span style={{ fontSize: 12 }}>{a.venue}</span>
                <span>{a.allocation}%</span>
                <span style={{ color: a.lpApr > 0 ? "#4ade80" : "#888" }}>{a.lpApr > 0 ? `${a.lpApr}%` : "—"}</span>
                <span>${fees.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Major LP Venues for Tokenized RWAs</h3>
        <ul style={{ marginTop: 12, paddingLeft: 20, lineHeight: 1.7, color: "#ccc", fontSize: 14 }}>
          <li><strong>PancakeSwap</strong> (BNB Chain) — deepest bStocks liquidity (NVDAB, TSLAB, etc.). Often highest fee APR on high-volume pairs.</li>
          <li><strong>Uniswap V3/V4</strong> (Ethereum, Base, Robinhood Chain) — Ondo, xStocks, and Robinhood stock tokens.</li>
          <li><strong>Raydium CLMM</strong> (Solana) — largest venue for xStocks and Backpack tokenized equities. $10B+ cumulative volume.</li>
          <li><strong>Meteora DLMM</strong> (Solana) — concentrated liquidity for xStocks. Efficient for narrower ranges.</li>
          <li>Aerodrome (Base), Orca (Solana), and others also host tokenized stock pools.</li>
        </ul>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        The vault does not chase a fixed list or equal weights. It holds idle cash until a name on the deposit chain passes the gates, then sizes a position against drawdown and the 8% pool cap. Fees are swept to idle. User does not pick the name. Simulation is illustrative of projected fee income only.
      </p>
    </div>
  );
}
