"use client";

import { useState } from "react";
import { useWriteContract, useReadContract, useChainId, useAccount } from "wagmi";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES, LOAN_TOKENS, COLLATERAL_TOKENS } from "../config/contracts";
import { parseUnits } from "viem";

const ERC20_ABI = [
  { name: "allowance", type: "function", stateMutability: "view", inputs: [{name:"owner",type:"address"},{name:"spender",type:"address"}], outputs: [{type:"uint256"}] },
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{name:"spender",type:"address"},{name:"amount",type:"uint256"}], outputs: [{type:"bool"}] },
] as const;

export default function Actions() {
  const [amount, setAmount] = useState("100");
  const [token, setToken] = useState<"loan" | "collateral">("loan");
  const { address, chain } = useAccount();
  const chainId = useChainId();
  const market = MARKET_ADDRESSES[chainId] || "0x0000000000000000000000000000000000000000";
  const { writeContract, isPending } = useWriteContract();

  const loanToken = LOAN_TOKENS[chainId] || "0x0000000000000000000000000000000000000000";
  const collatToken = COLLATERAL_TOKENS[chainId] || "0x0000000000000000000000000000000000000000";
  const spender = market;
  const tokenAddr = token === "loan" ? loanToken : collatToken;

  const { data: allowance } = useReadContract({
    address: tokenAddr,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address && spender ? [address, spender] : undefined,
  });

  const needsApproval = allowance !== undefined && allowance < parseUnits(amount || "0", 18);

  const approve = () => {
    if (!address || !chain) return;
    writeContract({
      address: tokenAddr,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [spender, parseUnits(amount || "0", 18) * BigInt(2)],
      account: address,
      chain,
    });
  };

  const act = (fn: "supply" | "borrow" | "repay" | "supplyCollateral") => {
    if (!address || !chain) return;
    const value = parseUnits(amount || "0", 18);
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: fn,
      args: [value],
      account: address,
      chain,
    });
  };

  return (
    <div className="card">
      <h3>Actions</h3>
      <div style={{ marginBottom: 12 }}>
        <label>
          <input type="radio" checked={token === "loan"} onChange={() => setToken("loan")} /> Loan Token
        </label>
        <label style={{ marginLeft: 12 }}>
          <input type="radio" checked={token === "collateral"} onChange={() => setToken("collateral")} /> Collateral
        </label>
      </div>
      <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" />
      <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
        {needsApproval && <button disabled={isPending} onClick={approve}>Approve</button>}
        <button disabled={isPending || needsApproval} onClick={() => act("supply")}>Supply</button>
        <button disabled={isPending || needsApproval} onClick={() => act("supplyCollateral")}>Add Collateral</button>
        <button disabled={isPending} onClick={() => act("borrow")}>Borrow</button>
        <button disabled={isPending || needsApproval} onClick={() => act("repay")}>Repay</button>
      </div>
      {needsApproval && <p style={{ color: "#fbbf24", fontSize: "0.85em" }}>Approval required before this action.</p>}
      {isPending && <p style={{ color: "#38bdf8" }}>Transaction pending…</p>}
    </div>
  );
}
