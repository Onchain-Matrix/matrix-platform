"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useChainId } from "wagmi";
import { parseUnits } from "viem";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES, LOAN_TOKENS, COLLATERAL_TOKENS } from "../config/contracts";
import CollateralList from "./CollateralList";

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
        args: [market, value],
        account: address,
        chain,
      });
    }
  };

  return (
    <div>
      <div className="section-header">
        <h2>Lend & Borrow · Isolated Markets</h2>
        <p>Supply assets to earn interest or post approved collateral and borrow against it. Each market is isolated. Collateral is accepted based on liquidity, volatility, and oracle reliability.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <div className="card">
          <h3>Available Markets</h3>
          <div style={{ marginTop: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #222" }}>
              <span>Stablecoin / WETH</span>
              <span style={{ color: "#4ade80" }}>Supply 3.2% · Borrow 5.1%</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
              <span>Stablecoin / WBTC</span>
              <span style={{ color: "#4ade80" }}>Supply 3.0% · Borrow 4.9%</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>Market Actions</h3>
          <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Action</label>
          <select value={action} onChange={(e) => setAction(e.target.value as any)} style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
            <option value="supply">Supply (earn interest)</option>
            <option value="borrow">Borrow</option>
            <option value="repay">Repay</option>
            <option value="supplyCollateral">Supply Collateral</option>
          </select>

          <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Amount</label>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />

          <button onClick={execute} disabled={!isConnected || isPending || !amount} style={{ marginTop: 16, width: "100%", padding: 10, background: "#4f46e5", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>
            {isPending ? "Confirming…" : isConnected ? "Approve & Continue" : "Connect Wallet"}
          </button>
        </div>
      </div>

      <CollateralList />

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Withdraw supplied assets when market liquidity allows. Isolation depends on the market. Monitor your health factor if borrowing. Collateral quality scores inform listing and LLTV.
      </p>
    </div>
  );
}
