"use client";

const BASKET = [
  { name: "OUSG (Ondo Treasuries)", allocation: 35, apy: 4.9, volatility: "Low", athDistance: "Near ATH", source: "Ondo", oracle: "Chainlink + Pyth" },
  { name: "syrupUSDC (Maple)", allocation: 25, apy: 5.2, volatility: "Low", athDistance: "-8% from ATH", source: "Maple", oracle: "Chainlink + Pyth" },
  { name: "JAAA (Centrifuge CLO)", allocation: 15, apy: 3.4, volatility: "Low", athDistance: "Near ATH", source: "Centrifuge", oracle: "Chainlink + Pyth" },
  { name: "USDC-USDT Uniswap v3", allocation: 15, apy: 1.5, volatility: "Very Low", athDistance: "Peg", source: "Uniswap", oracle: "TWAP + Chainlink" },
  { name: "USDC-USDT PancakeSwap", allocation: 10, apy: 0.4, volatility: "Very Low", athDistance: "Peg", source: "PancakeSwap", oracle: "TWAP + Chainlink" },
];

export default function BasketView() {
  const total = 500_000;
  const weightedApy = BASKET.reduce((sum, a) => sum + (a.allocation / 100) * a.apy, 0);
  const annual = (total * weightedApy) / 100;

  return (
    <div>
      <div className="section-header">
        <h2>RWA Basket · $500k Simulation</h2>
        <p>How $500k of stablecoins could be allocated across accepted RWAs and liquidity pools. Allocations are unequal by design — weighted toward lower volatility and distance from extremes. Oracle redundancy shown per asset.</p>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <span>Weighted APY</span>
          <span style={{ color: "#4ade80", fontWeight: 600 }}>{weightedApy.toFixed(2)}%</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Est. Annual Yield on $500k</span>
          <span style={{ color: "#4ade80", fontWeight: 600 }}>${annual.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
        </div>
      </div>

      <div className="table" style={{ marginTop: 24 }}>
        <div className="table-header">
          <span>Asset</span>
          <span>Allocation</span>
          <span>APY</span>
          <span>Volatility</span>
          <span>Price Context</span>
          <span>Oracle</span>
        </div>
        {BASKET.map((a) => (
          <div className="table-row" key={a.name}>
            <span>{a.name}</span>
            <span>{a.allocation}%</span>
            <span style={{ color: "#4ade80" }}>{a.apy}%</span>
            <span>{a.volatility}</span>
            <span>{a.athDistance}</span>
            <span>{a.oracle}</span>
          </div>
        ))}
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Metrics drawn from Ondo, Maple, Centrifuge, Uniswap, and PancakeSwap. Volatility and ATH/ATL distance inform allocation size. Dual-oracle (Chainlink + Pyth/TWAP) recommended for production. Yields are illustrative and not guaranteed.
      </p>
    </div>
  );
}
