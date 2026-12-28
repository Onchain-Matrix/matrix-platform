"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useChainId } from "wagmi";
import { parseUnits } from "viem";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES } from "../config/contracts";
import { useChainPreference } from "../context/ChainPreference";

export default function LiquidationView({ isConnected }: { isConnected: boolean }) {
  const [borrower, setBorrower] = useState("");
  const [repayAmount, setRepayAmount] = useState("");
  const { address, chain, isConnected: wagmiConnected } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const chainId = wagmiConnected ? connectedChainId : preferredChainId;
  const { writeContract, isPending } = useWriteContract();

  const market = MARKET_ADDRESSES[chainId] || "0x0000000000000000000000000000000000000000";

  const doLiquidate = () => {
    if (!address || !chain || !borrower || !repayAmount) return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "liquidate",
      args: [borrower as `0x${string}`, parseUnits(repayAmount, 18)],
      account: address,
      chain,
    });
  };

  return (
    <div>
      <div className="section-header">
        <h2>Liquidations</h2>
        <p>Repay debt of an unhealthy position and receive collateral at a 5% bonus. Close factor is 50% normally, or 100% when health factor is below 0.95.</p>
      </div>

      <div className="card" style={{ marginTop: 16, maxWidth: 480 }}>
        <label style={{ fontSize: 13 }}>Borrower Address</label>
        <input
          type="text"
          value={borrower}
          onChange={(e) => setBorrower(e.target.value)}
          placeholder="0x..."
          style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 12, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
        />
        <label style={{ fontSize: 13 }}>Repay Amount (loan token)</label>
        <input
          type="number"
          value={repayAmount}
          onChange={(e) => setRepayAmount(e.target.value)}
          placeholder="0.00"
          style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
        />
        <button
          onClick={doLiquidate}
          disabled={!isConnected || !borrower || !repayAmount || isPending || market === "0x0000000000000000000000000000000000000000"}
          style={{ width: "100%", marginTop: 16, padding: 12, background: "#f87171", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
        >
          Liquidate
        </button>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Only positions with health factor below 1 can be liquidated. You must have approved the market to spend the loan token before calling liquidate.
      </p>
    </div>
  );
}
