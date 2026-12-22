"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useChainId } from "wagmi";
import { parseUnits } from "viem";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES, LOAN_TOKENS, COLLATERAL_TOKENS } from "../config/contracts";

const ERC20_ABI = [
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{name:"spender",type:"address"},{name:"amount",type:"uint256"}], outputs: [{type:"bool"}] },
] as const;

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  const [amount, setAmount] = useState("");
  const [action, setAction] = useState<"supply" | "borrow" | "repay" | "supplyCollateral">("supply");
  const { address, chain } = useAccount();
  const chainId = useChainId();
  const { writeContract, isPending } = useWriteContract();

  const market = MARKET_ADDRESSES[chainId] || "0x0000000000000000000000000000000000000000";
  const loanToken = LOAN_TOKENS[chainId] || "0x0000000000000000000000000000000000000000";
  const collatToken = COLLATERAL_TOKENS[chainId] || "0x0000000000000000000000000000000000000000";

  const execute = () => {
    if (!address || !chain || !amount) return;
    const value = parseUnits(amount, 18);
    const isCollateral = action === "supplyCollateral";
    const token = isCollateral ? collatToken : loanToken;

    if (action === "borrow") {
      writeContract({
        address: market,
        abi: MATRIX_MARKET_ABI,
        functionName: "borrow",
        args: [value],
        account: address,
        chain,
      });
    } else {
      writeContract({
        address: token,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [market, value * BigInt(2)],
        account: address,
        chain,
      });
    }
  };

  return (
    <div>
      <div className="section-header">
        <h2>Lend & Borrow · Isolated Markets</h2>
        <p>Supply assets to earn interest or post approved collateral and borrow against it. Each market is isolated.</p>
      </div>

      <div className="card" style={{ maxWidth: 420 }}>
        <h3>Market Actions</h3>
        <div className="form">
          <label>Action</label>
          <select value={action} onChange={(e) => setAction(e.target.value as any)} disabled={!isConnected}>
            <option value="supply">Supply</option>
            <option value="borrow">Borrow</option>
            <option value="repay">Repay</option>
            <option value="supplyCollateral">Supply Collateral</option>
          </select>
          <label>Amount</label>
          <input type="number" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={!isConnected} />
          <button className="btn-sm" style={{ marginTop: 12 }} onClick={execute} disabled={!isConnected || isPending || !amount}>
            {isPending ? "Processing..." : action === "borrow" ? "Borrow" : "Approve & Continue"}
          </button>
        </div>
      </div>

      {!isConnected && (
        <p className="empty-note">Connect your wallet to supply, borrow, or manage positions.</p>
      )}

      <p className="disclaimer">
        Withdraw supplied assets when market liquidity allows. Isolation depends on the market. Monitor your health factor if borrowing.
      </p>
    </div>
  );
}
