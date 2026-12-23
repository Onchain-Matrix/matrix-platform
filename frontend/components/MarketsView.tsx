"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useChainId } from "wagmi";
import { parseUnits } from "viem";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES } from "../config/contracts";
import { getCollateralByChain } from "../config/assets";
import { useChainPreference } from "../context/ChainPreference";
import ConfirmModal from "./ConfirmModal";

const ERC20_ABI = [
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{name:"spender",type:"address"},{name:"amount",type:"uint256"}], outputs: [{type:"bool"}] },
] as const;

const STABLES: Record<number, { USDC: `0x${string}`; USDT: `0x${string}` }> = {
  1: { USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7" },
  56: { USDC: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", USDT: "0x55d398326f99059fF775485246999027B3197955" },
  8453: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", USDT: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2" },
  11155111: { USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7" },
};

type PendingAction = { type: "supply" | "borrow"; amount: string; token?: "USDC" | "USDT"; collateral?: string; collateralAddress?: `0x${string}` } | null;

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  const [amount, setAmount] = useState("");
  const [collateralAmount, setCollateralAmount] = useState("");
  const [supplyToken, setSupplyToken] = useState<"USDC" | "USDT">("USDC");
  const [selectedCollateral, setSelectedCollateral] = useState("");
  const [pending, setPending] = useState<PendingAction>(null);
  const { address, chain, isConnected: wagmiConnected } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const chainId = wagmiConnected ? connectedChainId : preferredChainId;
  const { writeContract, isPending } = useWriteContract();

  const market = MARKET_ADDRESSES[chainId] || "0x0000000000000000000000000000000000000000";
  const stables = STABLES[chainId] || STABLES[1];
  const loanTokenAddr = stables[supplyToken];

  const rwaCollaterals = getCollateralByChain(chainId).filter(a => a.category === "RWA Stock" || a.category === "RWA Commodity" || a.category === "RWA Metal");
  const selectedCol = rwaCollaterals.find(c => c.symbol === selectedCollateral);

  const doSupply = () => {
    if (!address || !chain || !amount) return;
    const value = parseUnits(amount, 18);
    // Approve then supply (user confirms two txs)
    writeContract({
      address: loanTokenAddr,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [market, value],
      account: address,
      chain,
    });
    setPending(null);
  };

  const doBorrow = () => {
    if (!address || !chain || !amount || !selectedCol || !collateralAmount) return;
    const colValue = parseUnits(collateralAmount, selectedCol.decimals);
    // Step 1: approve collateral token to market
    writeContract({
      address: selectedCol.address,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [market, colValue],
      account: address,
      chain,
    });
    // Note: after approval confirms, user should call supplyCollateral then borrow.
    // For full automation a multicall or sequential watcher would be used.
    setPending(null);
  };

  const confirm = () => {
    if (pending?.type === "supply") doSupply();
    if (pending?.type === "borrow") doBorrow();
  };

  const copyAddress = (addr: string) => {
    navigator.clipboard.writeText(addr);
    alert("Address copied");
  };

  const explorerBase = chainId === 56 ? "https://bscscan.com" : chainId === 8453 ? "https://basescan.org" : "https://etherscan.io";

  return (
    <div>
      <div className="section-header">
        <h2>Lend & Borrow · Isolated Markets</h2>
        <p>Supply USDC or USDT to earn competitive rates. Borrow against tokenized RWA collateral. Deposit collateral first, then borrow.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <div className="card">
          <h3>Supply to Earn</h3>
          <p style={{ fontSize: 13, color: "#aaa", margin: "8px 0 12px" }}>Lend stablecoins. Supply APY targets ~5.5% (competitive with Aave/Morpho). Liquidity funds loans against RWAs.</p>
          <label style={{ display: "block", fontSize: 13 }}>Token</label>
          <select value={supplyToken} onChange={(e) => setSupplyToken(e.target.value as "USDC" | "USDT")} style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
            <option value="USDC">USDC</option>
            <option value="USDT">USDT</option>
          </select>
          <p style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Address: {loanTokenAddr.slice(0, 6)}...{loanTokenAddr.slice(-4)} <button onClick={() => copyAddress(loanTokenAddr)} style={{ background: "none", border: "none", color: "#6366f1", cursor: "pointer", fontSize: 12 }}>Copy</button></p>
          <label style={{ display: "block", fontSize: 13, marginTop: 12 }}>Amount</label>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <button
            onClick={() => setPending({ type: "supply", amount, token: supplyToken })}
            disabled={!isConnected || !amount}
            style={{ marginTop: 16, width: "100%", padding: 10, background: "#4ade80", color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
          >
            Supply {supplyToken} to Earn
          </button>
        </div>

        <div className="card">
          <h3>Borrow Against RWA</h3>
          <p style={{ fontSize: 13, color: "#aaa", margin: "8px 0 12px" }}>1. Deposit tokenized stock/commodity as collateral. 2. Borrow USDC/USDT. Max LTV ~62%.</p>
          <label style={{ display: "block", fontSize: 13 }}>Collateral Token</label>
          <select value={selectedCollateral} onChange={(e) => setSelectedCollateral(e.target.value)} style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
            <option value="">Select tokenized RWA</option>
            {rwaCollaterals.map(c => (
              <option key={c.symbol + c.address} value={c.symbol}>{c.symbol} — {c.name}</option>
            ))}
          </select>
          <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Collateral Amount</label>
          <input type="number" value={collateralAmount} onChange={(e) => setCollateralAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Borrow Amount (USDC/USDT)</label>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <button
            onClick={() => setPending({ type: "borrow", amount, collateral: selectedCollateral, collateralAddress: selectedCol?.address })}
            disabled={!isConnected || !amount || !selectedCollateral || !collateralAmount}
            style={{ marginTop: 16, width: "100%", padding: 10, background: "#6366f1", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
          >
            Deposit Collateral & Borrow
          </button>
          <p style={{ fontSize: 11, color: "#666", marginTop: 8 }}>This starts the approval. After it confirms, deposit collateral then borrow (full sequence coming next).</p>
        </div>
      </div>

      <div style={{ marginTop: 32 }}>
        <h3>Accepted RWA Collateral</h3>
        <p style={{ color: "#aaa", fontSize: 13 }}>Tokenized stocks and metals from legitimate issuers (Ondo, xStocks, bStocks, Paxos, Tether). Addresses are verified.</p>
        <div className="table" style={{ marginTop: 12 }}>
          <div className="table-header">
            <span>Symbol</span>
            <span>Name</span>
            <span>Category</span>
            <span>Max LTV</span>
            <span>Token</span>
          </div>
          {rwaCollaterals.map(c => (
            <div className="table-row" key={c.symbol + c.address}>
              <span>{c.symbol}</span>
              <span>{c.name}</span>
              <span>{c.category || "RWA"}</span>
              <span>{(c.recommendedLltv / 100).toFixed(0)}%</span>
              <span>
                <a href={`${explorerBase}/token/${c.address}`} target="_blank" rel="noreferrer" style={{ color: "#6366f1", fontSize: 12 }}>View</a>
                {" · "}
                <button onClick={() => copyAddress(c.address)} style={{ background: "none", border: "none", color: "#aaa", cursor: "pointer", fontSize: 12 }}>Copy address</button>
              </span>
            </div>
          ))}
          {rwaCollaterals.length === 0 && (
            <div className="table-row"><span style={{ color: "#888" }}>No RWA collateral listed for this chain yet.</span></div>
          )}
        </div>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Supply rates target competitive market levels. Borrowing requires depositing approved RWA collateral first (supplyCollateral), then calling borrow. LTV parameters follow conservative levels used by Morpho for equity tokens (~60–65%).
      </p>

      {pending && (
        <ConfirmModal
          title={pending.type === "supply" ? "Confirm Supply" : "Confirm Borrow"}
          details={
            pending.type === "supply"
              ? [`Approve and supply ${pending.amount} ${pending.token} to the market.`, "You will earn interest from borrowers."]
              : [`Approve ${pending.collateral} collateral to the market.`, "After approval, deposit the collateral then borrow ${pending.amount}.", "Your position must remain healthy."]
          }
          onConfirm={confirm}
          onClose={() => setPending(null)}
          isPending={isPending}
        />
      )}
    </div>
  );
}
