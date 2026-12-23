"use client";

const BASKET = [
  { name: "NVDAon / USDC (Ondo)", chain: "Ethereum", allocation: 20, lpApr: 12, volume: "$1–4M", pool: "Uniswap", notes: "Fee APR from trading" },
  { name: "NVDAB / USDT (bStocks)", chain: "BNB Chain", allocation: 25, lpApr: 18, volume: "$40–90M", pool: "PancakeSwap", notes: "Highest volume tokenized stock" },
  { name: "TSLAon / USDC (Ondo)", chain: "Ethereum", allocation: 15, lpApr: 10, volume: "$3–4M", pool: "Uniswap", notes: "Fee APR" },
  { name: "TSLAB / USDT (bStocks)", chain: "BNB Chain", allocation: 15, lpApr: 14, volume: "High", pool: "PancakeSwap", notes: "Fee APR" },
  { name: "NVDAx / USDC (xStocks)", chain: "Solana", allocation: 15, lpApr: 15, volume: "$0.7–1.2M", pool: "Raydium", notes: "Fee APR" },
  { name: "TSLAx / USDC (xStocks)", chain: "Solana", allocation: 10, lpApr: 12, volume: "$1–8M", pool: "Raydium", notes: "Fee APR" },
];

export default function BasketView() {
  const total = 500_000;
  const weightedApr = BASKET.reduce((sum, a) => sum + (a.allocation / 100) * a.lpApr, 0);
  const annual = (total * weightedApr) / 100;

  return (
    <div>
      <div className="section-header">
        <h2>RWA Basket · $500k Simulation</h2>
        <p>Tokenized stocks from multiple chains providing liquidity to USDC/USDT pools and collecting trading-fee APY. Not lending interest.</p>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <span>Weighted Fee APR</span>
          <span style={{ color: "#4ade80", fontWeight: 600 }}>{weightedApr.toFixed(1)}%</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Est. Annual Fees on $500k</span>
          <span style={{ color: "#4ade80", fontWeight: 600 }}>${annual.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
        </div>
      </div>

      <div className="table" style={{ marginTop: 24 }}>
        <div className="table-header">
          <span>Pool</span>
          <span>Chain</span>
          <span>Allocation</span>
          <span>Fee APR</span>
          <span>24h Volume</span>
          <span>DEX</span>
        </div>
        {BASKET.map((a) => (
          <div className="table-row" key={a.name}>
            <span>{a.name}</span>
            <span>{a.chain}</span>
            <span>{a.allocation}%</span>
            <span style={{ color: "#4ade80" }}>{a.lpApr}%</span>
            <span>{a.volume}</span>
            <span>{a.pool}</span>
          </div>
        ))}
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Yield comes from trading fees earned by providing liquidity to tokenized stock / stablecoin pools. Impermanent loss applies. Allocations are unequal based on volume and liquidity depth.
      </p>
    </div>
  );
}
