"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { MATRIX_MARKET_ABI } from "../config/contracts";
import { getMarketsForChain } from "../config/markets";
import { useChainPreference } from "../context/ChainPreference";

export default function LiquidationView({ isConnected }: { isConnected: boolean }) {
  const [borrower, setBorrower] = useState("");
  const [repayAmount, setRepayAmount] = useState("");
  const [selectedMarketIndex, setSelectedMarketIndex] = useState(0);
  const { address, chain, isConnected: wagmiConnected } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const chainId = wagmiConnected ? connectedChainId : preferredChainId;
  const { writeContract, isPending } = useWriteContract();

  const availableMarkets = getMarketsForChain(chainId);
  const selectedMarket = availableMarkets[selectedMarketIndex] || availableMarkets[0];
  const market = selectedMarket?.address || "0x0000000000000000000000000000000000000000";

  const enabled = market !== "0x0000000000000000000000000000000000000000" && borrower.startsWith("0x") && borrower.length === 42;

  const { data: targetPos } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getAccruedUserPosition",
    args: enabled ? [borrower as `0x${string}`] : undefined,
    query: { enabled },
  });

  const { data: closeFactorOnChain } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getCloseFactor",
    args: enabled ? [borrower as `0x${string}`] : undefined,
    query: { enabled },
  });

  const { data: targetLTV } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getCurrentLTV",
    args: enabled ? [borrower as `0x${string}`] : undefined,
    query: { enabled },
  });

  const { data: targetLiqPrice } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getLiquidationPrice",
    args: enabled ? [borrower as `0x${string}`] : undefined,
    query: { enabled },
  });

  const repayBig = repayAmount ? parseUnits(repayAmount, 18) : 0n;
  const { data: estimatedSeize } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "estimateSeize",
    args: enabled && repayBig > 0n ? [borrower as `0x${string}`, repayBig] : undefined,
    query: { enabled: enabled && repayBig > 0n },
  });

  const doLiquidate = () => {
    if (!address || !chain || !borrower || !repayAmount || market === "0x0000000000000000000000000000000000000000") return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "liquidate",
      args: [borrower as `0x${string}`, parseUnits(repayAmount, 18)],
      account: address,
      chain,
    });
  };

  const pos = targetPos as any;
  const targetDebt = pos ? pos[1] : undefined;
  const targetHF = pos ? pos[3] : undefined;

  const setMaxRepay = () => {
    if (!targetDebt || !closeFactorOnChain) return;
    const max = (targetDebt as bigint * (closeFactorOnChain as bigint)) / 10n ** 18n;
    setRepayAmount(formatUnits(max, 18));
  };

  const hfDisplay = targetHF ? Number(formatUnits(targetHF as bigint, 18)).toFixed(4) : null;
  const isUnhealthy = targetHF && (targetHF as bigint) < 1e18n;
  const cfDisplay = closeFactorOnChain ? (Number(formatUnits(closeFactorOnChain as bigint, 18)) * 100).toFixed(0) : null;
  const seizeDisplay = estimatedSeize ? Number(formatUnits(estimatedSeize as bigint, 18)).toFixed(4) : null;
  const ltvDisplay = targetLTV ? (Number(formatUnits(targetLTV as bigint, 18)) * 100).toFixed(2) + "%" : null;
  const liqPriceDisplay = targetLiqPrice ? Number(formatUnits(targetLiqPrice as bigint, 18)).toFixed(4) : null;

  return (
    <div>
      <div className="section-header">
        <h2>Liquidations</h2>
        <p>Repay debt of an unhealthy position and receive collateral at a fixed 5% liquidation incentive. Close factor is 50% normally, or 100% when health factor is below 0.95. Metrics use accrued (pending interest) values for accuracy.</p>
      </div>

      {availableMarkets.length > 1 && (
        <div style={{ marginTop: 12 }}>
          <label style={{ fontSize: 13 }}>Select Market</label>
          <select
            value={selectedMarketIndex}
            onChange={(e) => setSelectedMarketIndex(Number(e.target.value))}
            style={{ width: "100%", maxWidth: 480, padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
          >
            {availableMarkets.map((m, i) => (
              <option key={m.address} value={i}>{m.name}</option>
            ))}
          </select>
        </div>
      )}

      <div className="card" style={{ marginTop: 16, maxWidth: 480 }}>
        <label style={{ fontSize: 13 }}>Borrower Address</label>
        <input
          type="text"
          value={borrower}
          onChange={(e) => setBorrower(e.target.value)}
          placeholder="0x..."
          style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 12, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
        />

        {hfDisplay && (
          <div style={{ marginBottom: 12, padding: 8, background: isUnhealthy ? "#3f1f1f" : "#1f3f1f", borderRadius: 6 }}>
            <div style={{ fontSize: 12, color: "#aaa" }}>Health Factor (accrued)</div>
            <div style={{ fontSize: 18, color: isUnhealthy ? "#f87171" : "#4ade80", fontWeight: 600 }}>{hfDisplay}</div>
            {targetDebt && <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>Debt (accrued): {Number(formatUnits(targetDebt as bigint, 18)).toFixed(2)}</div>}
            {pos && <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>Collateral: {Number(formatUnits(pos[2], 18)).toFixed(2)}</div>}
            {ltvDisplay && <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>Current LTV: {ltvDisplay}</div>}
            {liqPriceDisplay && <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>Liquidation Price: {liqPriceDisplay}</div>}
            {isUnhealthy && cfDisplay && (
              <div style={{ fontSize: 12, color: "#f87171", marginTop: 4 }}>Liquidatable · Close factor: {cfDisplay}% · Incentive: 5%</div>
            )}
            {seizeDisplay && repayAmount && (
              <div style={{ fontSize: 12, color: "#aaa", marginTop: 2 }}>Est. collateral seized: {seizeDisplay}</div>
            )}
          </div>
        )}

        <label style={{ fontSize: 13 }}>Repay Amount (loan token)</label>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            type="number"
            value={repayAmount}
            onChange={(e) => setRepayAmount(e.target.value)}
            placeholder="0.00"
            style={{ flex: 1, padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
          />
          {isUnhealthy && targetDebt && closeFactorOnChain && (
            <button
              onClick={setMaxRepay}
              style={{ padding: "8px 12px", marginTop: 4, background: "#333", color: "#fff", border: "1px solid #555", borderRadius: 6, cursor: "pointer" }}
            >
              Max
            </button>
          )}
        </div>
        <button
          onClick={doLiquidate}
          disabled={!isConnected || !borrower || !repayAmount || isPending || market === "0x0000000000000000000000000000000000000000"}
          style={{ width: "100%", marginTop: 16, padding: 12, background: "#f87171", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
        >
          Liquidate
        </button>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Only positions with health factor below 1 can be liquidated. Metrics reflect pending interest for more accurate risk assessment. You must have approved the market to spend the loan token before calling liquidate. Chainlink Automation keeper (MatrixLiquidationKeeper) can be registered to automate this.
      </p>
    </div>
  );
}
