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
  const [amount, setAmount] = useState("");
  const [action, setAction] = useState<"supply" | "borrow" | "repay" | "supplyCollateral">("supply");
  const { address, chain } = useAccount();
  const chainId = useChainId();
  const market = MARKET_ADDRESSES[chainId] || "0x0000000000000000000000000000000000000000";
  const { writeContract, isPending } = useWriteContract();

  const loanToken = LOAN_TOKENS[chainId] || "0x0000000000000000000000000000000000000000";
  const collatToken = COLLATERAL_TOKENS[chainId] || "0x0000000000000000000000000000000000000000";
  const isCollateralAction = action === "supplyCollateral";
  const tokenAddr = isCollateralAction ? collatToken : loanToken;

  const { data: allowance } = useReadContract({
    address: tokenAddr,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address && market ? [address, market] : undefined,
  });

  const parsedAmount = parseUnits(amount || "0", 18);
  const needsApproval = action !== "borrow" && allowance !== undefined && allowance < parsedAmount;

  const execute = () => {
    if (!address || !chain || !amount) return;
    const value = parseUnits(amount, 18);

    if (needsApproval) {
      writeContract({
        address: tokenAddr,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [market, value * BigInt(2)],
        account: address,
        chain,
      });
      return;
    }

    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: action,
      args: [value],
      account: address,
      chain,
    });
  };

  const actions = [
    { id: "supply" as const, label: "Supply" },
    { id: "borrow" as const, label: "Borrow" },
    { id: "repay" as const, label: "Repay" },
    { id: "supplyCollateral" as const, label: "Add Collateral" },
  ];

  return (
    <div className="card">
      <h3>Manage Position</h3>

      <div className="action-row">
        {actions.map((a) => (
          <button
            key={a.id}
            className={action === a.id ? "active" : ""}
            onClick={() => setAction(a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="input-group">
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
        />
      </div>

      <button className="btn-primary" disabled={isPending || !amount} onClick={execute}>
        {isPending ? "Pending…" : needsApproval ? "Approve" : action === "supply" ? "Supply" : action === "borrow" ? "Borrow" : action === "repay" ? "Repay" : "Add Collateral"}
      </button>

      {needsApproval && !isPending && <p className="warning">Approval required before this action.</p>}
      {isPending && <p className="pending">Transaction pending…</p>}
    </div>
  );
}
