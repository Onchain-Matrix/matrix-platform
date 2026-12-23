"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useChainId } from "wagmi";
import { parseUnits } from "viem";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES, LOAN_TOKENS } from "../config/contracts";
import { getCollateralByChain } from "../config/assets";
import { useChainPreference } from "../context/ChainPreference";
import ConfirmModal from "./ConfirmModal";

const ERC20_ABI = [
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{name:"spender",type:"address"},{name:"amount",type:"uint256"}], outputs: [{type:"bool"}] },
] as const;

type PendingAction = { type: "supply" | "borrow"; amount: string; collateral?: string } | null;

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  const [amount, setAmount] = useState("");
  const [selectedCollateral, setSelectedCollateral] = useState("");
  const [pending, setPending] = useState<PendingAction>(null);
  const { address, chain, isConnected: wagmiConnected } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const chainId = wagmiConnected ? connectedChainId : preferredChainId;
  const { writeContract, isPending } = useWriteContract();

  const market = MARKET_ADDRESSES[chainId] || "0x0000000000000000000000000000000000000000";
  const loanToken = LOAN_TOKENS[chainId] || "0x0000000000000000000000000000000000000000";

  const rwaCollaterals = getCollateralByChain(chainId).filter(a => a.category === "RWA Stock");

  const doSupply = () => {
    if (!address || !chain || !amount) return;
    const value = parseUnits(amount, 18);
    writeContract({
      address: loanToken,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [market, value],
      account: address,
      chain,
    });
    setPending(null);
  };

  const doBorrow = () => {
    if (!address || !chain || !amount || !selectedCollateral) return;
    const value = parseUnits(amount, 18);
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "borrow",
      args: [value],
      account: address,
      chain,
    });
    setPending(null);
  };

  const confirm = () => {
    if (pending?.type === "supply") doSupply();
    if (pending?.type === "borrow") doBorrow();
  };

  return (
    <div>
      <div className="section-header">
        <h2>Lend & Borrow · Isolated Markets</h2>
        <p>Supply USDC or USDT to earn yield. Borrowers post tokenized RWA collateral (stocks). Each market is isolated.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <div className="card">
          <h3>Supply USDC / USDT</h3>
          <p style={{ fontSize: 13, color: "#aaa", margin: "8px 0 12px" }}>Lend stablecoins to earn interest. This liquidity funds loans against tokenized RWAs.</p>
          <label style={{ display: "block", fontSize: 13 }}>Amount (USDC or USDT)</label>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <button
            onClick={() => setPending({ type: "supply", amount })}
            disabled={!isConnected || !amount}
            style={{ marginTop: 16, width: "100%", padding: 10, background: "#4ade80", color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
          >
            Supply to Earn
          </button>
        </div>

        <div className="card">
          <h3>Borrow Against RWA</h3>
          <p style={{ fontSize: 13, color: "#aaa", margin: "8px 0 12px" }}>Post tokenized stock (e.g. NVDAon) as collateral and borrow USDC/USDT.</p>
          <label style={{ display: "block", fontSize: 13 }}>Collateral</label>
          <select value={selectedCollateral} onChange={(e) => setSelectedCollateral(e.target.value)} style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
            <option value="">Select tokenized RWA</option>
            {rwaCollaterals.map(c => (
              <option key={c.symbol} value={c.symbol}>{c.symbol} — {c.name}</option>
            ))}
          </select>
          <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Borrow Amount (USDC/USDT)</label>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <button
            onClick={() => setPending({ type: "borrow", amount, collateral: selectedCollateral })}
            disabled={!isConnected || !amount || !selectedCollateral}
            style={{ marginTop: 16, width: "100%", padding: 10, background: "#6366f1", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
          >
            Borrow
          </button>
        </div>
      </div>

      <div style={{ marginTop: 32 }}>
        <h3>Accepted RWA Collateral</h3>
        <p style={{ color: "#aaa", fontSize: 13 }}>Tokenized stocks only. No pure crypto collateral in these markets.</p>
        <div className="table" style={{ marginTop: 12 }}>
          <div className="table-header">
            <span>Symbol</span>
            <span>Name</span>
            <span>LP APR</span>
            <span>Max LLTV</span>
          </div>
          {rwaCollaterals.map(c => (
            <div className="table-row" key={c.symbol}>
              <span>{c.symbol}</span>
              <span>{c.name}</span>
              <span style={{ color: "#4ade80" }}>{c.lpApr || "—"}</span>
              <span>{(c.recommendedLltv / 100).toFixed(0)}%</span>
            </div>
          ))}
          {rwaCollaterals.length === 0 && (
            <div className="table-row"><span style={{ color: "#888" }}>No RWA collateral listed for this chain yet.</span></div>
          )}
        </div>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Supplying USDC/USDT earns yield that funds loans against tokenized equities. Borrowers must maintain a healthy collateral ratio. Isolation is per market.
      </p>

      {pending && (
        <ConfirmModal
          title={pending.type === "supply" ? "Confirm Supply" : "Confirm Borrow"}
          details={
            pending.type === "supply"
              ? [`Supply ${pending.amount} USDC/USDT to the market.`, "You will earn interest from borrowers.", "This liquidity can fund loans against tokenized RWAs."]
              : [`Borrow ${pending.amount} USDC/USDT against ${pending.collateral}.`, "Your collateral must remain healthy.", "Monitor your health factor after the transaction."]
          }
          onConfirm={confirm}
          onClose={() => setPending(null)}
          isPending={isPending}
        />
      )}
    </div>
  );
}
