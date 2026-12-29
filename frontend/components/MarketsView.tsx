use client;

import { useState } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { MATRIX_MARKET_ABI } from "../config/contracts";
import { getMarketsForChain } from "../config/markets";
import { useChainPreference } from "../context/ChainPreference";
import HistoricalChart from "./HistoricalChart";

const SECONDS_PER_YEAR = 365 * 86400;

function toAPY(ratePerSecond: bigint | undefined): string {
  if (!ratePerSecond || ratePerSecond === 0n) return "0.00";
  const rate = Number(formatUnits(ratePerSecond, 18));
  const apy = (Math.exp(rate * SECONDS_PER_YEAR) - 1) * 100;
  return apy.toFixed(2);
}

function MarketOverview({ market }: { market: { address: `0x${string}`; name: string; lltv: number } }) {
  const { data: snapshot } = useReadContract({
    address: market.address,
    abi: MATRIX_MARKET_ABI,
    functionName: "getMarketSnapshot",
    query: { enabled: market.address !== "0x0000000000000000000000000000000000000000" },
  });
  const snap = snapshot as any;
  const supplyAPY = toAPY(snap?.[5]);
  const borrowAPY = toAPY(snap?.[4]);
  const util = snap ? (Number(formatUnits(snap[2], 18)) * 100).toFixed(1) : "—";
  return (
    <div style={{ padding: 8, background: "#1a1a1a", borderRadius: 6, fontSize: 13 }}>
      <div style={{ fontWeight: 600 }}>{market.name}</div>
      <div>Supply: {supplyAPY}% · Borrow: {borrowAPY}% · Util: {util}%</div>
    </div>
  );
}

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  const [amount, setAmount] = useState("");
  const [action, setAction] = useState<"supply" | "borrow" | "repay" | "withdraw" | "supplyCollateral" | "withdrawCollateral">("supply");
  const [selectedMarketIndex, setSelectedMarketIndex] = useState(0);
  const [eModeInput, setEModeInput] = useState("90");
  const [rfInput, setRfInput] = useState("10");
  const [incentiveInput, setIncentiveInput] = useState("5");
  const [pauseTarget, setPauseTarget] = useState(false);
  const [supplyCapInput, setSupplyCapInput] = useState("");
  const [borrowCapInput, setBorrowCapInput] = useState("");
  const [debtCeilingInput, setDebtCeilingInput] = useState("");
  const [reservesWithdrawAmount, setReservesWithdrawAmount] = useState("");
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

  const { data: debtCeilingRem } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "availableUnderDebtCeiling",
    query: { enabled },
  });

  const { data: rates0 } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getRatesAtUtilization",
    args: [0n],
    query: { enabled },
  });
  const { data: rates50 } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getRatesAtUtilization",
    args: [parseUnits("0.5", 18)],
    query: { enabled },
  });
  const { data: rates80 } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getRatesAtUtilization",
    args: [parseUnits("0.8", 18)],
    query: { enabled },
  });
  const { data: rates95 } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getRatesAtUtilization",
    args: [parseUnits("0.95", 18)],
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

  const { data: distanceToLiq } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getDistanceToLiquidation",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: riskInd } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getRiskIndicators",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });
  const { data: borrowCapacity } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getBorrowCapacity",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: reserveFactor } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "reserveFactor",
    query: { enabled },
  });

  const { data: annualizedRates } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getAnnualizedRates",
    query: { enabled },
  });

  const { data: protocolReserves } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "protocolReserves",
    query: { enabled },
  });

  const { data: eModeEnabled } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "eModeEnabled",
    query: { enabled },
  });

  const { data: effectiveLLTV } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getEffectiveLLTV",
    query: { enabled },
  });

  const { data: marketOwner } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "owner",
    query: { enabled },
  });

  const { data: closeFactor } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getCloseFactor",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: isPaused } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "paused",
    query: { enabled },
  });

  const { data: liqIncentive } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "liquidationIncentive",
    query: { enabled },
  });

  const isOwner = address && marketOwner && address.toLowerCase() === (marketOwner as string).toLowerCase();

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

  const setEMode = () => {
    if (!address || !chain || !isOwner) return;
    const lltv = parseUnits((Number(eModeInput) / 100).toString(), 18);
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "setEMode",
      args: [lltv],
      account: address,
      chain,
    });
  };

  const setReserveFactor = () => {
    if (!address || !chain || !isOwner) return;
    const rf = parseUnits((Number(rfInput) / 100).toString(), 18);
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "setReserveFactor",
      args: [rf],
      account: address,
      chain,
    });
  };

  const setPausedFn = () => {
    if (!address || !chain || !isOwner) return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "setPaused",
      args: [pauseTarget],
      account: address,
      chain,
    });
  };

  const setLiquidationIncentive = () => {
    if (!address || !chain || !isOwner) return;
    const incentive = parseUnits((1 + Number(incentiveInput) / 100).toString(), 18);
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "setLiquidationIncentive",
      args: [incentive],
      account: address,
      chain,
    });
  };

  const setCaps = () => {
    if (!address || !chain || !isOwner) return;
    const s = supplyCapInput ? parseUnits(supplyCapInput, 18) : 0n;
    const b = borrowCapInput ? parseUnits(borrowCapInput, 18) : 0n;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "setCaps",
      args: [s, b],
      account: address,
      chain,
    });
  };

  const setDebtCeilingFn = () => {
    if (!address || !chain || !isOwner) return;
    const c = debtCeilingInput ? parseUnits(debtCeilingInput, 18) : 0n;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "setDebtCeiling",
      args: [c],
      account: address,
      chain,
    });
  };

  const withdrawReservesFn = () => {
    if (!address || !chain || !isOwner || !reservesWithdrawAmount) return;
    const amt = parseUnits(reservesWithdrawAmount, 18);
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "withdrawReserves",
      args: [address, amt],
      account: address,
      chain,
    });
  };

  const setMax = () => {
    if (!snapshot || !underCaps || !userPos) return;
    const pos = userPos as any;
    let maxAmount = "0";
    if (action === "supply") {
      const rem = underCaps[0];
      maxAmount = rem === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? "1000" : formatUnits(rem, 18);
    } else if (action === "borrow") {
      const capacity = (borrowCapacity as bigint) || 0n;
      maxAmount = formatUnits(capacity > 0n ? capacity : 0n, 18);
    } else if (action === "repay") {
      maxAmount = formatUnits(pos[1], 18);
    } else if (action === "withdraw") {
      maxAmount = formatUnits(pos[0], 18);
    } else if (action === "withdrawCollateral") {
      maxAmount = formatUnits(pos[2], 18);
    }
    setAmount(maxAmount);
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
  const dRem = debtCeilingRem ? (debtCeilingRem === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? "Unlimited" : Number(formatUnits(debtCeilingRem as bigint, 18)).toFixed(2)) : "—";

  const pos = userPos as any;
  const userSupplied = pos ? Number(formatUnits(pos[0], 18)).toFixed(2) : "—";
  const userBorrowed = pos ? Number(formatUnits(pos[1], 18)).toFixed(2) : "—";
  const userColl = pos ? Number(formatUnits(pos[2], 18)).toFixed(2) : "—";
  const userHF = pos && pos[3] < BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? Number(formatUnits(pos[3], 18)).toFixed(4) : "∞";
  const userMaxB = pos ? Number(formatUnits(pos[4], 18)).toFixed(2) : "—";
  const capacityDisplay = borrowCapacity ? Number(formatUnits(borrowCapacity as bigint, 18)).toFixed(2) : "—";

  const ltvDisplay = currentLTV ? (Number(formatUnits(currentLTV as bigint, 18)) * 100).toFixed(2) + "%" : "—";
  const liqPriceDisplay = liqPrice ? Number(formatUnits(liqPrice as bigint, 18)).toFixed(4) : "—";
  const rfDisplay = reserveFactor ? (Number(formatUnits(reserveFactor as bigint, 18)) * 100).toFixed(1) + "%" : "—";
  const reservesDisplay = protocolReserves ? Number(formatUnits(protocolReserves as bigint, 18)).toFixed(4) : "—";
  const eModeDisplay = eModeEnabled ? `Enabled (${effectiveLLTV ? (Number(formatUnits(effectiveLLTV as bigint, 18)) * 100).toFixed(0) : "—"}%)` : "Disabled";
  const closeFactorDisplay = closeFactor ? (Number(formatUnits(closeFactor as bigint, 18)) * 100).toFixed(0) + "%" : "—";
  const pausedDisplay = isPaused ? "PAUSED" : "Active";
  const incentiveDisplay = liqIncentive ? ((Number(formatUnits(liqIncentive as bigint, 18)) - 1) * 100).toFixed(1) + "%" : "—";

  const highUtil = riskInd ? riskInd[5] : utilNum > 80;
  const lowHF = riskInd ? riskInd[4] : (userHF !== "∞" && Number(userHF) < 1.2);

  const curve = [
    { label: "0%", rates: rates0 },
    { label: "50%", rates: rates50 },
    { label: "80%", rates: rates80 },
    { label: "95%", rates: rates95 },
  ];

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
        <p>Supply loan tokens to earn yield or borrow against collateral. Rates and risk metrics update live (positions include pending interest). Max button fills based on caps, liquidity, health, and utilization headroom. APY shows both continuous compounding approximation and simple annualized rates for transparency. Rate curve samples show how rates evolve with utilization. Historical charts track utilization and rates over time (auto-loads /snapshots.json). Utilization headroom shows distance to the 95% cap. Risk level aggregates health factor for quick assessment. Flash loans available (9 bps premium to protocol reserves). E-mode available for correlated assets (higher LLTV). Owners can configure e-mode, reserve factor, pause, liquidation incentive, caps, debt ceiling, and withdraw reserves directly.</p>
      </div>

      {availableMarkets.length > 1 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 13, marginBottom: 8 }}>All Markets Overview</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {availableMarkets.map((m) => (
              <MarketOverview key={m.address} market={m} />
            ))}
          </div>
          <label style={{ fontSize: 13, marginTop: 12, display: "block" }}>Select Market</label>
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
            <div className="stat"><div className="stat-label">Supply APY (cont.)</div><div className="stat-value positive">{supplyAPY}% p.a.</div></div>
            <div className="stat"><div className="stat-label">Borrow APY (cont.)</div><div className="stat-value">{borrowAPY}% p.a.</div></div>
            <div className="stat"><div className="stat-label">Supply APY (simple)</div><div className="stat-value positive">{annualizedRates ? (Number(formatUnits((annualizedRates as any)[1], 18)) * 100).toFixed(2) : "—"}% p.a.</div></div>
            <div className="stat"><div className="stat-label">Borrow APY (simple)</div><div className="stat-value">{annualizedRates ? (Number(formatUnits((annualizedRates as any)[0], 18)) * 100).toFixed(2) : "—"}% p.a.</div></div>
            <div className="stat"><div className="stat-label">Utilization</div><div className="stat-value" style={{ color: highUtil ? "#fbbf24" : undefined }}>{util}%</div></div>
            <div className="stat"><div className="stat-label">Available Liquidity</div><div className="stat-value">{avail}</div></div>
            <div className="stat"><div className="stat-label">Total Supply</div><div className="stat-value">{supply}</div></div>
            <div className="stat"><div className="stat-label">Total Borrow</div><div className="stat-value">{borrow}</div></div>
            <div className="stat"><div className="stat-label">Oracle Price</div><div className="stat-value">{price}</div></div>
            <div className="stat"><div className="stat-label">Reserve Factor</div><div className="stat-value">{rfDisplay}</div></div>
            <div className="stat"><div className="stat-label">Protocol Reserves</div><div className="stat-value">{reservesDisplay}</div></div>
            <div className="stat"><div className="stat-label">Supply Cap Remaining</div><div className="stat-value">{sRem}</div></div>
            <div className="stat"><div className="stat-label">Borrow Cap Remaining</div><div className="stat-value">{bRem}</div></div>
            <div className="stat"><div className="stat-label">Debt Ceiling Remaining</div><div className="stat-value">{dRem}</div></div>
            <div className="stat"><div className="stat-label">Util Headroom</div><div className="stat-value">{snap ? Math.max(0, 95 - utilNum).toFixed(1) + "%" : "—"}</div></div>
            <div className="stat"><div className="stat-label">E-Mode</div><div className="stat-value" style={{ color: eModeEnabled ? "#4ade80" : undefined }}>{eModeDisplay}</div></div>
            <div className="stat"><div className="stat-label">Status</div><div className="stat-value" style={{ color: isPaused ? "#f87171" : "#4ade80" }}>{pausedDisplay}</div></div>
            <div className="stat"><div className="stat-label">Liq Incentive</div><div className="stat-value">{incentiveDisplay}</div></div>
            <div className="stat"><div className="stat-label">Risk Level</div><div className="stat-value" style={{ color: Number(userHF) < 1.2 ? "#f87171" : Number(userHF) < 1.5 ? "#fbbf24" : "#4ade80" }}>{userHF === "∞" ? "Safe" : Number(userHF) < 1.2 ? "Danger" : Number(userHF) < 1.5 ? "Caution" : "Safe"}</div></div>
          </div>

          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 13, marginBottom: 8, color: "#aaa" }}>Rate Curve (continuous APY samples)</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {curve.map((c) => {
                const r = c.rates as any;
                const s = r ? toAPY(r[1]) : "—";
                const b = r ? toAPY(r[0]) : "—";
                return (
                  <div key={c.label} style={{ padding: 8, background: "#111", borderRadius: 6, minWidth: 90, textAlign: "center", fontSize: 12 }}>
                    <div style={{ fontWeight: 600 }}>{c.label}</div>
                    <div style={{ color: "#4ade80" }}>S {s}%</div>
                    <div>B {b}%</div>
                  </div>
                );
              })}
            </div>
          </div>

          <HistoricalChart />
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
            <div className="stat"><div className="stat-label">Health Factor</div><div className="stat-value" style={{ color: lowHF ? "#f87171" : undefined }}>{userHF}</div></div>
            <div className="stat"><div className="stat-label">Current LTV</div><div className="stat-value">{ltvDisplay}</div></div>
            <div className="stat"><div className="stat-label">Liquidation Price</div><div className="stat-value">{liqPriceDisplay}</div></div>
            <div className="stat"><div className="stat-label">Distance to Liq</div><div className="stat-value">{distanceToLiq ? (Number(formatUnits(distanceToLiq as bigint, 18)) * 100).toFixed(2) + "%" : "—"}</div></div>
            <div className="stat"><div className="stat-label">Borrow Capacity</div><div className="stat-value">{capacityDisplay}</div></div>
            <div className="stat"><div className="stat-label">Close Factor</div><div className="stat-value">{closeFactorDisplay}</div></div>
          </div>
        </div>
      )}

      {isOwner && (
        <div className="card" style={{ marginTop: 16, maxWidth: 480 }}>
          <h3>Owner Controls</h3>
          <p style={{ fontSize: 12, color: "#aaa", marginTop: 4 }}>Only visible to the market owner. Changes take effect immediately. For production, route via Timelock.</p>
          <div style={{ marginTop: 12 }}>
            <label style={{ fontSize: 13 }}>E-Mode LLTV (%)</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input
                type="number"
                value={eModeInput}
                onChange={(e) => setEModeInput(e.target.value)}
                placeholder="90"
                style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
              />
              <button onClick={setEMode} disabled={isPending} style={{ padding: "8px 16px", background: "#4ade80", color: "#000", border: "none", borderRadius: 6, cursor: "pointer" }}>
                Set E-Mode
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>0 to disable. Must be > base LLTV and ≤ 95%.</div>
          </div>
          <div style={{ marginTop: 16 }}>
            <label style={{ fontSize: 13 }}>Reserve Factor (%)</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input
                type="number"
                value={rfInput}
                onChange={(e) => setRfInput(e.target.value)}
                placeholder="10"
                style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
              />
              <button onClick={setReserveFactor} disabled={isPending} style={{ padding: "8px 16px", background: "#60a5fa", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>
                Set RF
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>0–50%. Portion of interest to protocol reserves.</div>
          </div>
          <div style={{ marginTop: 16 }}>
            <label style={{ fontSize: 13 }}>Pause Market</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4, alignItems: "center" }}>
              <label style={{ fontSize: 12 }}>
                <input type="checkbox" checked={pauseTarget} onChange={(e) => setPauseTarget(e.target.checked)} /> Pause
              </label>
              <button onClick={setPausedFn} disabled={isPending} style={{ padding: "8px 16px", background: "#f87171", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>
                Set Pause
              </button>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <label style={{ fontSize: 13 }}>Liquidation Incentive (%)</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input
                type="number"
                value={incentiveInput}
                onChange={(e) => setIncentiveInput(e.target.value)}
                placeholder="5"
                style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
              />
              <button onClick={setLiquidationIncentive} disabled={isPending} style={{ padding: "8px 16px", background: "#fbbf24", color: "#000", border: "none", borderRadius: 6, cursor: "pointer" }}>
                Set Incentive
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>0–15%. Bonus seized by liquidators (default 5%).</div>
          </div>
          <div style={{ marginTop: 16 }}>
            <label style={{ fontSize: 13 }}>Supply Cap</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input
                type="number"
                value={supplyCapInput}
                onChange={(e) => setSupplyCapInput(e.target.value)}
                placeholder="0 = unlimited"
                style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
              />
            </div>
            <label style={{ fontSize: 13, marginTop: 8, display: "block" }}>Borrow Cap</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input
                type="number"
                value={borrowCapInput}
                onChange={(e) => setBorrowCapInput(e.target.value)}
                placeholder="0 = unlimited"
                style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
              />
              <button onClick={setCaps} disabled={isPending} style={{ padding: "8px 16px", background: "#a78bfa", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>
                Set Caps
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>0 = no cap. Enforced on supply / borrow.</div>
          </div>
          <div style={{ marginTop: 16 }}>
            <label style={{ fontSize: 13 }}>Debt Ceiling</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input
                type="number"
                value={debtCeilingInput}
                onChange={(e) => setDebtCeilingInput(e.target.value)}
                placeholder="0 = unlimited"
                style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
              />
              <button onClick={setDebtCeilingFn} disabled={isPending} style={{ padding: "8px 16px", background: "#f472b6", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>
                Set Ceiling
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>Isolation-style total borrow limit. 0 = none.</div>
          </div>
          <div style={{ marginTop: 16 }}>
            <label style={{ fontSize: 13 }}>Withdraw Reserves</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input
                type="number"
                value={reservesWithdrawAmount}
                onChange={(e) => setReservesWithdrawAmount(e.target.value)}
                placeholder="Amount"
                style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
              />
              <button onClick={withdrawReservesFn} disabled={isPending} style={{ padding: "8px 16px", background: "#34d399", color: "#000", border: "none", borderRadius: 6, cursor: "pointer" }}>
                Withdraw
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>Sends protocol reserves (interest + flash premiums) to owner.</div>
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
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount"
            style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}
          />
          <button
            onClick={setMax}
            style={{ padding: "8px 12px", background: "#333", color: "#fff", border: "1px solid #444", borderRadius: 6, cursor: "pointer" }}
          >
            Max
          </button>
        </div>
        <button
          onClick={doAction}
          disabled={isPending || !isConnected}
          style={{
            marginTop: 12,
            width: "100%",
            padding: 10,
            background: isPending ? "#444" : "#6366f1",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            cursor: isPending || !isConnected ? "not-allowed" : "pointer",
          }}
        >
          {isPending ? "Pending..." : action.charAt(0).toUpperCase() + action.slice(1)}
        </button>
      </div>
    </div>
  );
}
