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
        Assets are listed based on liquidity, volatility, oracle reliability, and market depth.
      </p>
      <div className="table">
        <div className="table-header">
          <span>Asset</span>
          <span>Symbol</span>
          <span>Liquidity</span>
          <span>Volatility</span>
          <span>Oracle</span>
          <span>Max LLTV</span>
          <span>Notes</span>
        </div>
        {assets.map((a) => (
          <div className="table-row" key={a.symbol}>
            <span>{a.name}</span>
            <span>{a.symbol}</span>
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
