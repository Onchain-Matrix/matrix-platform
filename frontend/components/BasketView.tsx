"use client";

import { useState } from "react";

const SIZES = [
  { label: "$100k", value: 100_000 },
  { label: "$500k", value: 500_000 },
  { label: "$10M", value: 10_000_000 },
];

// Illustrative basket for simulation only. Real allocation follows the open policy (any name that passes gates, sized to drawdown + 8% pool cap).
const SIM_BASKET = [
  { name: "NVDAon / USDC", chain: "Ethereum", allocation: 22, lpApr: 11.5 },
  { name: "TSLAon / USDC", chain: "Ethereum", allocation: 18, lpApr: 10.2 },
  { name: "NVDAB / USDT", chain: "BNB Chain", allocation: 20, lpApr: 16.8 },
  { name: "PAXG / USDC", chain: "Ethereum", allocation: 15, lpApr: 8.4 },
  { name: "MSFTon / USDC", chain: "Ethereum", allocation: 12, lpApr: 9.1 },
  { name: "Idle cash", chain: "—", allocation: 13, lpApr: 0 },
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
          <li>The deepest real book on that chain that still passes the gates is selected. Brand is not a reason.</li>
          <li>Size is drawdown target times the 8% pool cap. Never the whole vault. Never fixed weights.</li>
          <li>Actions: add (one bite), trim, harvest (bank the gain), close, or hold. Idle cash stays idle if no book passes.</li>
          <li>No yield chase. A thin book with a high printed rate is closed.</li>
        </ul>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Simulation — Example Basket</h3>
        <p style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>
          Illustrative only. Real vault does not use fixed weights. Shows what projected LP fee income could look like if these books pass the gates.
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
            <span>Allocation</span>
            <span>LP Fee APR</span>
            <span>Annual Fees on Size</span>
          </div>
          {SIM_BASKET.map((a) => {
            const portion = (a.allocation / 100) * size;
            const fees = portion * (a.lpApr / 100);
            return (
              <div className="table-row" key={a.name}>
                <span>{a.name}</span>
                <span>{a.chain}</span>
                <span>{a.allocation}%</span>
                <span style={{ color: a.lpApr > 0 ? "#4ade80" : "#888" }}>{a.lpApr > 0 ? `${a.lpApr}%` : "—"}</span>
                <span>${fees.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Example Eligible Names (when books pass)</h3>
        <p style={{ marginTop: 8, fontSize: 14, color: "#aaa" }}>
          NVDAon, TSLAon, MSFTon, AAPLon, AMZNon, GOOGLon, PAXG, XAUT, and others — only if their pool on the deposit chain has sufficient TVL, 2% depth, and a reliable price source. Open on one chain never opens it on another.
        </p>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        The vault does not chase a fixed list or equal weights. It holds idle cash until a name on the deposit chain passes the gates, then sizes a position against drawdown and the 8% pool cap. Fees are swept to idle. User does not pick the name. Simulation is illustrative of projected fee income only.
      </p>
    </div>
  );
}
