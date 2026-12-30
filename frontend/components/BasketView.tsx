"use client";

import { useState } from "react";

const SIZES = [
  { label: "$100k", value: 100_000 },
  { label: "$500k", value: 500_000 },
  { label: "$10M", value: 10_000_000 },
];

const SIM_BASKET = [
  { name: "NVDAB / USDT", chain: "BNB", venue: "PancakeSwap", allocation: 6, lpApr: 18.5, link: "https://pancakeswap.finance/liquidity/pool/bsc/0x8FB4243b553aC29BA088aCf00B9B7dA24bD6690C" },
  { name: "TSLAB / USDT", chain: "BNB", venue: "PancakeSwap", allocation: 4, lpApr: 16.2, link: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
  { name: "SOXLB / USDT", chain: "BNB", venue: "PancakeSwap", allocation: 4, lpApr: 22.4, link: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
  { name: "QQQB / USDT", chain: "BNB", venue: "PancakeSwap", allocation: 3, lpApr: 15.8, link: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
  { name: "SPCXB / USDT", chain: "BNB", venue: "PancakeSwap", allocation: 2, lpApr: 13.8, link: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
  { name: "NVDAon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 4, lpApr: 12.4, link: "https://app.uniswap.org/explore/pools" },
  { name: "TSLAon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 3, lpApr: 10.8, link: "https://app.uniswap.org/explore/pools" },
  { name: "ORCLon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 3, lpApr: 8.2, link: "https://app.uniswap.org/explore/pools" },
  { name: "MSFTon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 9.1, link: "https://app.uniswap.org/explore/pools" },
  { name: "AAPLon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 8.4, link: "https://app.uniswap.org/explore/pools" },
  { name: "AMZNon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 8.0, link: "https://app.uniswap.org/explore/pools" },
  { name: "GOOGLon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 7.8, link: "https://app.uniswap.org/explore/pools" },
  { name: "METAon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 8.7, link: "https://app.uniswap.org/explore/pools" },
  { name: "NFLXon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 9.4, link: "https://app.uniswap.org/explore/pools" },
  { name: "COINon / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 11.5, link: "https://app.uniswap.org/explore/pools" },
  { name: "PAXG / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 7.6, link: "https://app.uniswap.org/explore/pools" },
  { name: "XAUT / USDC", chain: "Ethereum", venue: "Uniswap", allocation: 2, lpApr: 6.9, link: "https://app.uniswap.org/explore/pools" },
  { name: "NVDAx / USDC", chain: "Solana", venue: "Raydium", allocation: 3, lpApr: 14.1, link: "https://raydium.io/clmm/" },
  { name: "TSLAx / USDC", chain: "Solana", venue: "Raydium", allocation: 3, lpApr: 13.5, link: "https://raydium.io/clmm/" },
  { name: "QQQx / USDC", chain: "Solana", venue: "Raydium", allocation: 2, lpApr: 11.2, link: "https://raydium.io/clmm/" },
  { name: "SPYx / USDC", chain: "Solana", venue: "Raydium", allocation: 2, lpApr: 10.8, link: "https://raydium.io/clmm/" },
  { name: "SPCXx / USDC", chain: "Solana", venue: "Raydium", allocation: 2, lpApr: 15.2, link: "https://raydium.io/clmm/" },
  { name: "NVDAx / USDC", chain: "Solana", venue: "Meteora", allocation: 2, lpApr: 13.8, link: "https://app.meteora.ag/" },
  { name: "TSLAx / USDC", chain: "Solana", venue: "Meteora", allocation: 2, lpApr: 12.9, link: "https://app.meteora.ag/" },
  { name: "NVDAc / USDC", chain: "Base", venue: "Aerodrome", allocation: 2, lpApr: 16.5, link: "https://aerodrome.finance/" },
  { name: "TSLAc / USDC", chain: "Base", venue: "Aerodrome", allocation: 2, lpApr: 14.2, link: "https://aerodrome.finance/" },
  { name: "Idle Cash", chain: "—", venue: "—", allocation: 28, lpApr: 0, link: "" },
];

export default function BasketView() {
  const [size, setSize] = useState(500_000);

  const weightedApr = SIM_BASKET.reduce((sum, a) => sum + (a.allocation / 100) * a.lpApr, 0);
  const annualFees = size * (weightedApr / 100);
  const invested = SIM_BASKET.filter(a => a.lpApr > 0).reduce((s, a) => s + a.allocation, 0);

  return (
    <div style={{ maxWidth: 960, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 13, color: "#888", letterSpacing: 1, textTransform: "uppercase" }}>Simulation</div>
        <h2 style={{ fontSize: 32, fontWeight: 600, margin: "4px 0 8px" }}>Example RWA Basket</h2>
        <p style={{ color: "#aaa", fontSize: 15, maxWidth: 640 }}>
          Illustrative allocation across tokenized stocks, commodities, and metals. Yield comes from LP fees. Principal preservation is the goal.
        </p>
      </div>

      {/* Size selector */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        {SIZES.map((s) => (
          <button
            key={s.value}
            onClick={() => setSize(s.value)}
            style={{
              padding: "10px 20px",
              background: size === s.value ? "#fff" : "transparent",
              color: size === s.value ? "#000" : "#fff",
              border: "1px solid #333",
              borderRadius: 8,
              cursor: "pointer",
              fontWeight: 500,
              fontSize: 14,
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 32 }}>
        <div style={{ background: "#111", border: "1px solid #222", borderRadius: 12, padding: 20 }}>
          <div style={{ fontSize: 12, color: "#888" }}>Portfolio Size</div>
          <div style={{ fontSize: 24, fontWeight: 600, marginTop: 4 }}>${size.toLocaleString()}</div>
        </div>
        <div style={{ background: "#111", border: "1px solid #222", borderRadius: 12, padding: 20 }}>
          <div style={{ fontSize: 12, color: "#888" }}>Weighted Fee APR</div>
          <div style={{ fontSize: 24, fontWeight: 600, marginTop: 4, color: "#4ade80" }}>{weightedApr.toFixed(1)}%</div>
        </div>
        <div style={{ background: "#111", border: "1px solid #222", borderRadius: 12, padding: 20 }}>
          <div style={{ fontSize: 12, color: "#888" }}>Projected Annual Fees</div>
          <div style={{ fontSize: 24, fontWeight: 600, marginTop: 4, color: "#4ade80" }}>${annualFees.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
        </div>
      </div>

      {/* Holdings */}
      <div style={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #222", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontWeight: 600 }}>Holdings</div>
          <div style={{ fontSize: 13, color: "#888" }}>{invested}% allocated · {100 - invested}% idle</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1.2fr 1fr 1fr", padding: "12px 20px", fontSize: 12, color: "#888", borderBottom: "1px solid #222" }}>
          <div>Asset</div>
          <div>Chain</div>
          <div>Venue</div>
          <div>Allocation</div>
          <div>Fee APR</div>
          <div style={{ textAlign: "right" }}>Annual Fees</div>
        </div>

        {SIM_BASKET.map((a, i) => {
          const portion = (a.allocation / 100) * size;
          const fees = portion * (a.lpApr / 100);
          return (
            <div
              key={i}
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1fr 1fr 1.2fr 1fr 1fr",
                padding: "14px 20px",
                fontSize: 14,
                borderBottom: i < SIM_BASKET.length - 1 ? "1px solid #1a1a1a" : "none",
                alignItems: "center",
              }}
            >
              <div>
                {a.link ? (
                  <a href={a.link} target="_blank" rel="noreferrer" style={{ color: "#fff", textDecoration: "none" }}>{a.name}</a>
                ) : (
                  <span style={{ color: "#aaa" }}>{a.name}</span>
                )}
              </div>
              <div style={{ color: "#aaa" }}>{a.chain}</div>
              <div style={{ color: "#aaa", fontSize: 13 }}>{a.venue}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ flex: 1, height: 6, background: "#222", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ width: `${Math.min(a.allocation * 3, 100)}%`, height: "100%", background: a.lpApr > 0 ? "#6366f1" : "#444" }} />
                </div>
                <span style={{ minWidth: 32, fontSize: 13 }}>{a.allocation}%</span>
              </div>
              <div style={{ color: a.lpApr > 0 ? "#4ade80" : "#666" }}>{a.lpApr > 0 ? `${a.lpApr}%` : "—"}</div>
              <div style={{ textAlign: "right", color: fees > 0 ? "#fff" : "#666" }}>${fees.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
            </div>
          );
        })}
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#666", lineHeight: 1.6 }}>
        Simulation only. Real vault uses dynamic sizing based on depth, price gates, and drawdown limits. Preferred range is ±20% concentrated. Most positions stay under 5%. Click any asset to open its pool.
      </p>
    </div>
  );
}
