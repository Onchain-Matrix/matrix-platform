"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useReadContract } from "wagmi";
import { parseUnits } from "viem";

const ERC20_ABI = [
  { name: "allowance", type: "function", stateMutability: "view", inputs: [{name:"owner",type:"address"},{name:"spender",type:"address"}], outputs: [{type:"uint256"}] },
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{name:"spender",type:"address"},{name:"amount",type:"uint256"}], outputs: [{type:"bool"}] },
] as const;

const VAULT_ABI = [
  { name: "deposit", type: "function", stateMutability: "nonpayable", inputs: [{name:"assets",type:"uint256"},{name:"receiver",type:"address"}], outputs: [{type:"uint256"}] },
  { name: "redeem", type: "function", stateMutability: "nonpayable", inputs: [{name:"shares",type:"uint256"},{name:"receiver",type:"address"},{name:"owner",type:"address"}], outputs: [{type:"uint256"}] },
] as const;

type Props = {
  vault: { name: string; asset: string; address: `0x${string}` };
  mode: "deposit" | "redeem";
  onClose: () => void;
};

export default function VaultModal({ vault, mode, onClose }: Props) {
  const [amount, setAmount] = useState("");
  const [stable, setStable] = useState<"USDC" | "USDT">("USDC");
  const [rateType, setRateType] = useState<"fixed" | "variable">("fixed");
  const { address, chain, isConnected } = useAccount();
  const { writeContract, isPending } = useWriteContract();

  const { data: allowance } = useReadContract({
    address: vault.address,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address ? [address, vault.address] : undefined,
  });

  const parsed = parseUnits(amount || "0", 18);
  const needsApproval = mode === "deposit" && allowance !== undefined && allowance < parsed;

  const approve = () => {
    if (!address || !chain) return;
    writeContract({
      address: vault.address,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [vault.address, parsed * BigInt(2)],
      account: address,
      chain,
    });
  };

  const deposit = () => {
    if (!address || !chain || !amount) return;
    writeContract({
      address: vault.address,
      abi: VAULT_ABI,
      functionName: "deposit",
      args: [parsed, address],
      account: address,
      chain,
    });
  };

  const redeem = () => {
    if (!address || !chain || !amount) return;
    writeContract({
      address: vault.address,
      abi: VAULT_ABI,
      functionName: "redeem",
      args: [parsed, address, address],
      account: address,
      chain,
    });
  };

  const action = mode === "deposit" ? (needsApproval ? approve : deposit) : redeem;
  const label = mode === "deposit" ? (needsApproval ? "Approve" : "Deposit") : "Redeem";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{mode === "deposit" ? "Deposit into" : "Redeem from"} {vault.name}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {mode === "deposit" && (
            <>
              <label>Asset</label>
              <select value={stable} onChange={(e) => setStable(e.target.value as "USDC" | "USDT")} style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 12, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
                <option value="USDC">USDC</option>
                <option value="USDT">USDT</option>
              </select>

              <label>Rate Type</label>
              <select value={rateType} onChange={(e) => setRateType(e.target.value as "fixed" | "variable")} style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 12, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
                <option value="fixed">Fixed — 5.2% (lending)</option>
                <option value="variable">Variable — projected LP fees</option>
              </select>
              <p style={{ fontSize: 12, color: "#888", marginTop: -8, marginBottom: 12 }}>
                {rateType === "fixed"
                  ? "Fixed rate from isolated lending markets."
                  : "Projected APY from trading fees on RWA liquidity pools. Actual fees vary with volume."}
              </p>
            </>
          )}
          <label>Amount ({mode === "deposit" ? stable : "shares"})</label>
          <input
            type="number"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={!isConnected}
          />
          <div className="modal-actions">
            {!isConnected ? (
              <p className="empty-note">Connect wallet to continue</p>
            ) : (
              <button className="btn-launch" onClick={action} disabled={isPending || !amount}>
                {isPending ? "Processing..." : label}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
