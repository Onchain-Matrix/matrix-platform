"use client";

import { useState } from "react";

const SIZES = [
  { label: "$100k", value: 100_000 },
  { label: "$500k", value: 500_000 },
  { label: "$10M", value: 10_000_000 },
];

// Expanded basket across major platforms. Most under 5%. Preferred range ±20% concentrated.
const SIM_BASKET = [
  // PancakeSwap (BNB)
  { name: "NVDAB / USDT", chain: "BNB Chain", venue: "PancakeSwap V3", allocation: 6, lpApr: 18.5, link: "https://pancakeswap.finance/liquidity/pool/bsc/0x8FB4243b553aC29BA088aCf00B9B7dA24bD6690C" },
  { name: "TSLAB / USDT", chain: "BNB Chain", venue: "PancakeSwap V3", allocation: 4, lpApr: 16.2, link: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
  { name: "SOXLB / USDT", chain: "BNB Chain", venue: "PancakeSwap V3", allocation: 4, lpApr: 22.4, link: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
  { name: "QQQB / USDT", chain: "BNB Chain", venue: "PancakeSwap V3", allocation: 3, lpApr: 15.8, link: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
  { name: "SPCXB / USDT", chain: "BNB Chain", venue: "PancakeSwap V3", allocation: 2, lpApr: 13.8, link: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
  // Uniswap (Ethereum)
  { name: "NVDAon / USDC", chain: "Ethereum", venue: "Uniswap V4", allocation: 4, lpApr: 12.4, link: "https://app.uniswap.org/explore/pools/ethereum/0xa9a6651fba74df1aab94065ffaabe750d6ed835b94a9e28925ec79beec2d5f73" },
  { name: "TSLAon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 3, lpApr: 10.8, link: "https://app.uniswap.org/explore/pools" },
  { name: "ORCLon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 3, lpApr: 8.2, link: "https://app.uniswap.org/explore/pools" },
  { name: "MSFTon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 9.1, link: "https://app.uniswap.org/explore/pools" },
  { name: "AAPLon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 8.4, link: "https://app.uniswap.org/explore/pools" },
  { name: "AMZNon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 8.0, link: "https://app.uniswap.org/explore/pools" },
  { name: "GOOGLon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 7.8, link: "https://app.uniswap.org/explore/pools" },
  { name: "METAon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 8.7, link: "https://app.uniswap.org/explore/pools" },
  { name: "NFLXon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 9.4, link: "https://app.uniswap.org/explore/pools" },
  { name: "COINon / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 11.5, link: "https://app.uniswap.org/explore/pools" },
  { name: "PAXG / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 7.6, link: "https://app.uniswap.org/explore/pools" },
  { name: "XAUT / USDC", chain: "Ethereum", venue: "Uniswap V3", allocation: 2, lpApr: 6.9, link: "https://app.uniswap.org/explore/pools" },
  // Raydium (Solana)
  { name: "NVDAx / USDC", chain: "Solana", venue: "Raydium CLMM", allocation: 3, lpApr: 14.1, link: "https://raydium.io/clmm/" },
  { name: "TSLAx / USDC", chain: "Solana", venue: "Raydium CLMM", allocation: 3, lpApr: 13.5, link: "https://raydium.io/clmm/" },
  { name: "QQQx / USDC", chain: "Solana", venue: "Raydium", allocation: 2, lpApr: 11.2, link: "https://raydium.io/clmm/" },
  { name: "SPYx / USDC", chain: "Solana", venue: "Raydium", allocation: 2, lpApr: 10.8, link: "https://raydium.io/clmm/" },
  { name: "SPCXx / USDC", chain: "Solana", venue: "Raydium", allocation: 2, lpApr: 15.2, link: "https://raydium.io/clmm/" },
  // Meteora (Solana)
  { name: "NVDAx / USDC", chain: "Solana", venue: "Meteora DLMM", allocation: 2, lpApr: 13.8, link: "https://app.meteora.ag/" },
  { name: "TSLAx / USDC", chain: "Solana", venue: "Meteora DLMM", allocation: 2, lpApr: 12.9, link: "https://app.meteora.ag/" },
  // Aerodrome (Base)
  { name: "NVDAc / USDC", chain: "Base", venue: "Aerodrome", allocation: 2, lpApr: 16.5, link: "https://aerodrome.finance/" },
  { name: "TSLAc / USDC", chain: "Base", venue: "Aerodrome", allocation: 2, lpApr: 14.2, link: "https://aerodrome.finance/" },
  { name: "Idle cash", chain: "—", venue: "—", allocation: 28, lpApr: 0, link: "" },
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
          <li>Any tokenized stock, commodity, or metal whose book on this chain passes the minimum depth and price gates is eligible. Not a fixed blue-chip list.</li>
          <li>A strong underlying can still be allocated even if the on-chain pool is thinner, as long as basic gates are met. Pool size is not the only criterion.</li>
          <li>When the existing book is thin, the vault can become the major (or primary) liquidity provider for that tokenized asset. This is an intended outcome for high-conviction names.</li>
          <li>Preferred range is concentrated ±20% around the current price on all platforms. No infinite (full-range) positions.</li>
          <li>Among eligible names, the deepest real book on that chain that still passes the gates is preferred. Brand is not a reason.</li>
          <li>Size is drawdown target times the 8% pool cap. Never the whole vault. Never fixed weights. Most positions stay under 5%.</li>
          <li>Actions: add (one bite), trim, harvest (bank the gain), close, or hold. Idle cash stays idle if no book passes.</li>
          <li>No yield chase. A thin book with a high printed rate is closed unless the underlying itself is high conviction.</li>
        </ul>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Simulation — Example Basket Across Platforms</h3>
        <p style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>
          Illustrative only. Real vault does not use fixed weights. Click any asset to open the pool on its LP platform and verify. Fee APRs are typical ranges. Actual fees vary with volume. Most positions under 5%. Preferred range ±20% concentrated on all platforms (PancakeSwap, Uniswap, Raydium, Meteora, Aerodrome).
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
          {SIM_BASKET.map((a, i) => {
            const portion = (a.allocation / 100) * size;
            const fees = portion * (a.lpApr / 100);
            return (
              <div className="table-row" key={i}>
                <span>
                  {a.link ? (
                    <a href={a.link} target="_blank" rel="noreferrer" style={{ color: "#6366f1" }}>{a.name}</a>
                  ) : (
                    a.name
                  )}
                </span>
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
        <h3>Top 10 LP Platforms for RWAs</h3>
        <p style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>Ranked by current relevance and depth for tokenized stocks, commodities, and metals. Preferred range on all: ±20% concentrated.</p>
        <ol style={{ marginTop: 12, paddingLeft: 20, lineHeight: 1.8, color: "#ccc", fontSize: 14 }}>
          <li><strong>Raydium</strong> (Solana) — Largest venue for xStocks and Backpack. $10B+ cumulative equity volume.</li>
          <li><strong>PancakeSwap</strong> (BNB Chain) — Deepest bStocks liquidity (NVDAB, TSLAB, SOXLB, QQQB, SPCXB).</li>
          <li><strong>Uniswap V3 / V4</strong> (Ethereum, Base, Robinhood Chain) — Primary venue for Ondo and Robinhood stock tokens.</li>
          <li><strong>Meteora</strong> (Solana) — Strong DLMM liquidity for xStocks. Efficient concentrated ranges.</li>
          <li><strong>Aerodrome</strong> (Base) — Main DEX for Coinbase tokenized stocks (NVDAc, TSLAc, etc.).</li>
          <li><strong>Orca</strong> (Solana) — Whirlpool pools for xStocks. Cleaner fee-only venue.</li>
          <li><strong>Curve</strong> (Ethereum and others) — Relevant for commodity and metal pairs (PAXG, XAUT).</li>
          <li><strong>Balancer</strong> (Ethereum, Arbitrum) — Weighted RWA baskets and some commodity pairs.</li>
          <li><strong>Pendle</strong> (multi-chain) — Main yield-trading venue for tokenized stocks (fixed yield, PT/YT).</li>
          <li><strong>Venus</strong> (BNB Chain) — Lending + LP integration. Accepts many bStocks as collateral.</li>
        </ol>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        The vault does not chase a fixed list or equal weights. It holds idle cash until a name on the deposit chain passes the gates, then sizes a position against drawdown and the 8% pool cap. Preferred range is ±20% concentrated (no infinite) on all platforms. Strong underlyings can be included even with thinner books — the vault can become the major liquidity provider for those names. Most positions stay under 5%. Fees are swept to idle. User does not pick the name. Simulation is illustrative of projected fee income only. Click any asset name to open the pool on its LP platform.
      </p>
    </div>
  );
}
