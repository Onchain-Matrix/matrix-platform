"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { MATRIX_MARKET_ABI } from "../config/contracts";
import { getMarketsForChain } from "../config/markets";
import { useChainPreference } from "../context/ChainPreference";

const SECONDS_PER_YEAR = 365 * 86400;

function toAPY(ratePerSecond: bigint | undefined): string {
  if (!ratePerSecond) return "—";
  const apy = Number(formatUnits(ratePerSecond, 18)) * SECONDS_PER_YEAR * 100;
  return apy.toFixed(2);
}

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  const [amount, setAmount] = useState("");
  const [action, setAction] = useState<"supply" | "borrow" | "repay" | "withdraw" | "supplyCollateral" | "withdrawCollateral">("supply");
  const [selectedMarketIndex, setSelectedMarketIndex] = useState(0);
  const { address, chain, isConnected: wagmiConnected } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const chainId = wagmiConnected ? connectedChainId : preferredChainId;
  const { writeContract, isPending } = useWriteContract();

  const availableMarkets = getMarketsForChain(chainId);
  const selectedMarket = availableMarkets[selectedMarketIndex] || availableMarkets[0];
  const market = selectedMarket?.address || "0x0000000000000000000000000000000000000000";

  const enabled = market !== "0x0000000000000000000000000000000000000000";

  const { data: snapshot } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getMarketSnapshot",
    query: { enabled },
  });

  const { data: underCaps } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "availableUnderCaps",
    query: { enabled },
  });

  const { data: userPos } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getAccruedUserPosition",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: currentLTV } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getCurrentLTV",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: liqPrice } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getLiquidationPrice",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: reserveFactor } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "reserveFactor",
    query: { enabled },
  });

  const doAction = () => {
    if (!address || !chain || !amount || market === "0x0000000000000000000000000000000000000000") return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: action,
      args: [parseUnits(amount, 18)],
      account: address,
      chain,
    });
  };

  const snap = snapshot as any;
  const supply = snap ? Number(formatUnits(snap[0], 18)).toFixed(2) : "—";
  const borrow = snap ? Number(formatUnits(snap[1], 18)).toFixed(2) : "—";
  const utilNum = snap ? Number(formatUnits(snap[2], 18)) * 100 : 0;
  const util = snap ? utilNum.toFixed(2) : "—";
  const avail = snap ? Number(formatUnits(snap[3], 18)).toFixed(2) : "—";
  const borrowAPY = toAPY(snap?.[4]);
  const supplyAPY = toAPY(snap?.[5]);
  const price = snap ? Number(formatUnits(snap[6], 18)).toFixed(4) : "—";

  const sRem = underCaps ? (underCaps[0] === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? "Unlimited" : Number(formatUnits(underCaps[0], 18)).toFixed(2)) : "—";
  const bRem = underCaps ? (underCaps[1] === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? "Unlimited" : Number(formatUnits(underCaps[1], 18)).toFixed(2)) : "—";

  const pos = userPos as any;
  const userSupplied = pos ? Number(formatUnits(pos[0], 18)).toFixed(2) : "—";
  const userBorrowed = pos ? Number(formatUnits(pos[1], 18)).toFixed(2) : "—";
  const userColl = pos ? Number(formatUnits(pos[2], 18)).toFixed(2) : "—";
  const userHF = pos && pos[3] < BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? Number(formatUnits(pos[3], 18)).toFixed(4) : "∞";
  const userMaxB = pos ? Number(formatUnits(pos[4], 18)).toFixed(2) : "—";

  const ltvDisplay = currentLTV ? (Number(formatUnits(currentLTV as bigint, 18)) * 100).toFixed(2) + "%" : "—";
  const liqPriceDisplay = liqPrice ? Number(formatUnits(liqPrice as bigint, 18)).toFixed(4) : "—";
  const rfDisplay = reserveFactor ? (Number(formatUnits(reserveFactor as bigint, 18)) * 100).toFixed(1) + "%" : "—";

  const highUtil = utilNum > 80;
  const lowHF = userHF !== "∞" && Number(userHF) < 1.2;

  const actions = [
    { id: "supply" as const, label: "Supply" },
    { id: "borrow" as const, label: "Borrow" },
    { id: "repay" as const, label: "Repay" },
    { id: "withdraw" as const, label: "Withdraw" },
    { id: "supplyCollateral" as const, label: "Add Collateral" },
    { id: "withdrawCollateral" as const, label: "Withdraw Collateral" },
  ];

  return (
    <div>
      <div className="section-header">
        <h2>Isolated Markets</h2>
        <p>Supply loan tokens to earn yield or borrow against collateral. Rates and risk metrics update live (positions include pending interest).</p>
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
              <option key={m.address} value={i}>{m.name} (LLTV {(m.lltv / 100).toFixed(0)}%)</option>
            ))}
          </select>
        </div>
      )}

      {selectedMarket && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>{selectedMarket.name}</h3>
          {highUtil && (
            <div style={{ marginTop: 8, padding: 8, background: "#3f2f1f", borderRadius: 6, fontSize: 13, color: "#fbbf24" }}>
              High utilization ({util}%). Borrow rates elevated. Consider supplying or reducing borrows.
            </div>
          )}
          <div className="stats" style={{ marginTop: 12 }}>
            <div className="stat"><div className="stat-label">Supply APY</div><div className="stat-value positive">{supplyAPY}% p.a.</div></div>
            <div className="stat"><div className="stat-label">Borrow APY</div><div className="stat-value">{borrowAPY}% p.a.</div></div>
            <div className="stat"><div className="stat-label">Utilization</div><div className="stat-value" style={{ color: highUtil ? "#fbbf24" : undefined }}>{util}%</div></div>
            <div className="stat"><div className="stat-label">Available Liquidity</div><div className="stat-value">{avail}</div></div>
            <div className="stat"><div className="stat-label">Total Supply</div><div className="stat-value">{supply}</div></div>
            <div className="stat"><div className="stat-label">Total Borrow</div><div className="stat-value">{borrow}</div></div>
            <div className="stat"><div className="stat-label">Oracle Price</div><div className="stat-value">{price}</div></div>
            <div className="stat"><div className="stat-label">Reserve Factor</div><div className="stat-value">{rfDisplay}</div></div>
            <div className="stat"><div className="stat-label">Supply Cap Remaining</div><div className="stat-value">{sRem}</div></div>
            <div className="stat"><div className="stat-label">Borrow Cap Remaining</div><div className="stat-value">{bRem}</div></div>
          </div>
        </div>
      )}

      {address && pos && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Your Position <span style={{ fontSize: 12, color: "#888" }}>(accrued)</span></h3>
          {lowHF && (
            <div style={{ marginTop: 8, padding: 8, background: "#3f1f1f", borderRadius: 6, fontSize: 13, color: "#f87171" }}>
              Low health factor ({userHF}). Risk of liquidation. Add collateral or repay debt.
            </div>
          )}
          <div className="stats" style={{ marginTop: 12 }}>
            <div className="stat"><div className="stat-label">Supplied</div><div className="stat-value">{userSupplied}</div></div>
            <div className="stat"><div className="stat-label">Borrowed</div><div className="stat-value">{userBorrowed}</div></div>
            <div className="stat"><div className="stat-label">Collateral</div><div className="stat-value">{userColl}</div></div>
            <div className="stat"><div className="stat-label">Health Factor</div><div className="stat-value" style={{ color: Number(userHF) < 1.2 ? "#f87171" : "#4ade80" }}>{userHF}</div></div>
            <div className="stat"><div className="stat-label">Max Borrow</div><div className="stat-value">{userMaxB}</div></div>
            <div className="stat"><div className="stat-label">Current LTV</div><div className="stat-value">{ltvDisplay}</div></div>
            <div className="stat"><div className="stat-label">Liquidation Price</div><div className="stat-value">{liqPriceDisplay}</div></div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 16, maxWidth: 480 }}>
        <h3>Actions</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {actions.map((a) => (
            <button
              key={a.id}
              onClick={() => setAction(a.id)}
              style={{
                padding: "6px 12px",
                background: action === a.id ? "#6366f1" : "#1a1a1a",
                color: "#fff",
                border: "1px solid #333",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount"
          style={{ width: "100%", padding: 8, marginTop: 12, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
        />
        <button
          onClick={doAction}
          disabled={!isConnected || !amount || isPending || market === "0x0000000000000000000000000000000000000000"}
          style={{ width: "100%", marginTop: 12, padding: 12, background: "#6366f1", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}
        >
          {isPending ? "Pending…" : action.charAt(0).toUpperCase() + action.slice(1)}
        </button>
        <p style={{ marginTop: 8, fontSize: 12, color: "#888" }}>Approve the market to spend tokens before supply / repay / collateral actions.</p>
      </div>
    </div>
  );
}
