"use client";

import { useChainId } from "wagmi";
import { getCollateralByChain } from "../config/assets";

export default function CollateralList() {
  const chainId = useChainId();
  const assets = getCollateralByChain(chainId);

  if (assets.length === 0) {
    return <p className="empty-note">No collateral assets configured for this chain.</p>;
  }

  return (
    <div style={{ marginTop: 24 }}>
      <h3>Accepted Collateral</h3>
      <p style={{ color: "#aaa", fontSize: 13, margin: "4px 0 12px" }}>
        Assets are listed based on liquidity, volatility, oracle reliability, and market depth. RWA stocks include approximate LP APR for providing liquidity to their main stablecoin pools.
      </p>
      <div className="table" style={{ overflowX: "auto" }}>
        <div className="table-header" style={{ minWidth: 900 }}>
          <span>Asset</span>
          <span>Symbol</span>
          <span>Category</span>
          <span>LP APR</span>
          <span>24h Vol</span>
          <span>Pool Size</span>
          <span>Liq</span>
          <span>Volat</span>
          <span>Oracle</span>
          <span>Max LLTV</span>
          <span>Notes</span>
        </div>
        {assets.map((a) => (
          <div className="table-row" key={a.symbol + a.chainId} style={{ minWidth: 900 }}>
            <span>{a.name}</span>
            <span>{a.symbol}</span>
            <span>{a.category || "Crypto"}</span>
            <span style={{ color: "#4ade80" }}>{a.lpApr || "—"}</span>
            <span>{a.volume24h || "—"}</span>
            <span>{a.poolSize || "—"}</span>
            <span>{a.liquidityScore}</span>
            <span>{a.volatilityScore}</span>
            <span>{a.oracleReliability}</span>
            <span>{(a.recommendedLltv / 100).toFixed(0)}%</span>
            <span style={{ fontSize: 12, color: "#aaa" }}>{a.notes}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
