"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { MATRIX_MARKET_ABI } from "../config/contracts";
import { getMarketsForChain } from "../config/markets";
import { useChainPreference } from "../context/ChainPreference";

export default function LiquidationView() {
  const [borrower, setBorrower] = useState("");
  const [repayAmount, setRepayAmount] = useState("");
  const [selectedMarketIndex, setSelectedMarketIndex] = useState(0);
  const { address, chain } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const chainId = chain?.id || preferredChainId;
  const { writeContract, isPending } = useWriteContract();

  const availableMarkets = getMarketsForChain(chainId);
  const selectedMarket = availableMarkets[selectedMarketIndex] || availableMarkets[0];
  const market = selectedMarket?.address || "0x0000000000000000000000000000000000000000";
  const enabled = market !== "0x0000000000000000000000000000000000000000" && !!borrower;

  const { data: closeFactor } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getCloseFactor",
    args: borrower ? [borrower as `0x${string}`] : undefined,
    query: { enabled },
  });

  const { data: seizeEstimate } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "estimateSeize",
    args: borrower && repayAmount ? [borrower as `0x${string}`, parseUnits(repayAmount || "0", 18)] : undefined,
    query: { enabled: enabled && !!repayAmount },
  });

  const { data: hf } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "healthFactor",
    args: borrower ? [borrower as `0x${string}`] : undefined,
    query: { enabled },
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

  const cf = closeFactor ? Number(formatUnits(closeFactor as bigint, 18)) * 100 : 0;
  const seize = seizeEstimate ? Number(formatUnits(seizeEstimate as bigint, 18)).toFixed(4) : "—";
  const hfDisplay = hf && hf !== BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? Number(formatUnits(hf as bigint, 18)).toFixed(4) : "∞";

  return (
    <div>
      <div className="section-header">
        <h2>Liquidation</h2>
        <p>Liquidate unhealthy positions. Close factor is 50% above 0.95 HF and 100% at or below. Liquidation incentive is 5% (seized collateral = repaid * 1.05 / price).</p>
      </div>
      {availableMarkets.length > 1 && (
        <select
          value={selectedMarketIndex}
          onChange={(e) => setSelectedMarketIndex(Number(e.target.value))}
          style={{ marginTop: 12, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
        >
          {availableMarkets.map((m, i) => (
            <option key={m.address} value={i}>{m.name}</option>
          ))}
        </select>
      )}
      <div className="card" style={{ marginTop: 16, maxWidth: 480 }}>
        <label>Borrower address</label>
        <input
          value={borrower}
          onChange={(e) => setBorrower(e.target.value)}
          placeholder="0x..."
          style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
        />
        <label style={{ marginTop: 12, display: "block" }}>Repay amount</label>
        <input
          type="number"
          value={repayAmount}
          onChange={(e) => setRepayAmount(e.target.value)}
          placeholder="Amount of loan token"
          style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
        />
        <div style={{ marginTop: 12, fontSize: 13 }}>
          <div>Health Factor: {hfDisplay}</div>
          <div>Close Factor: {cf.toFixed(0)}%</div>
          <div>Estimated collateral seized: {seize} (includes 5% incentive)</div>
        </div>
        <button
          onClick={doLiquidate}
          disabled={!address || !borrower || !repayAmount || isPending}
          style={{ width: "100%", marginTop: 12, padding: 12, background: "#ef4444", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
        >
          {isPending ? "Pending…" : "Liquidate"}
        </button>
      </div>
    </div>
  );
}
