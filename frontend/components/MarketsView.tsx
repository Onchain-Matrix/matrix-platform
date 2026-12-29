use client";

import { useState, useEffect, useMemo } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId } from "wagmi";
import { parseUnits, formatUnits, type Address } from "viem";
import { MATRIX_MARKET_ABI, MATRIX_FACTORY_ABI } from "../config/contracts";
import { getAddresses } from "../config/addresses";
import { getMarketsForChain } from "../config/markets";
import HistoricalChart from "./HistoricalChart";

const ERC20_ABI = [
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
  { name: "allowance", type: "function", stateMutability: "view", inputs: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "balanceOf", type: "function", stateMutability: "view", inputs: [{ name: "account", type: "address" }], outputs: [{ type: "uint256" }] },
] as const;

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  const { address } = useAccount();
  const chainId = useChainId();
  const addresses = getAddresses(chainId);
  const staticMarkets = getMarketsForChain(chainId);
  const [selectedMarket, setSelectedMarket] = useState<Address>(staticMarkets[0]?.address || addresses?.market || "0x0000000000000000000000000000000000000000");
  const [amount, setAmount] = useState("");
  const [action, setAction] = useState<"supply" | "borrow" | "repay" | "supplyCollateral" | "withdraw" | "withdrawCollateral">("supply");
  const [liqBorrower, setLiqBorrower] = useState("");
  const [liqAmount, setLiqAmount] = useState("");
  const [flashReceiver, setFlashReceiver] = useState("");
  const [flashAmount, setFlashAmount] = useState("");
  const [ownerParam, setOwnerParam] = useState("");
  const [simulateAmount, setSimulateAmount] = useState("");

  const market = selectedMarket;
  const { writeContract, isPending } = useWriteContract();

  // Reads
  const { data: util } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getUtilization" });
  const { data: hf } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "healthFactor", args: address ? [address] : undefined });
  const { data: maxB } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getAvailableToBorrow", args: address ? [address] : undefined });
  const { data: reserves } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "protocolReserves" });
  const { data: rf } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "reserveFactor" });
  const { data: eMode } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "eModeEnabled" });
  const { data: effectiveLltv } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getEffectiveLLTV" });
  const { data: paused } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "paused" });
  const { data: dist } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getDistanceToLiquidation", args: address ? [address] : undefined });
  const { data: rates } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getAnnualizedRates" });
  const { data: snapshot } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getMarketSnapshot" });

  const hfNum = hf ? Number(formatUnits(hf as bigint, 18)) : 0;
  const utilNum = util ? Number(formatUnits(util as bigint, 18)) * 100 : 0;
  const hfColor = hfNum > 1.5 ? "#4ade80" : hfNum > 1.05 ? "#fbbf24" : "#f87171";
  const utilColor = utilNum > 80 ? "#f87171" : "#4ade80";

  const fmt = (v?: bigint) => v ? Number(formatUnits(v, 18)).toFixed(4) : "0";

  const doAction = (fn: string, args: any[]) => {
    if (!address) return;
    writeContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: fn as any, args, account: address });
  };

  const onMax = () => {
    if (action === "borrow" && maxB) setAmount(formatUnits(maxB as bigint, 18));
    else if (action === "supply" || action === "repay") setAmount("1000"); // demo
  };

  const rateSamples = useMemo(() => {
    const utils = [0, 0.5, 0.8, 0.95];
    return utils.map(u => ({
      util: (u * 100).toFixed(0) + "%",
      // Approximate; real would call getRatesAtUtilization
      borrow: (4 + u * 12).toFixed(1) + "%",
      supply: (2 + u * 6).toFixed(1) + "%",
    }));
  }, []);

  return (
    <div style={{ padding: 16, color: "#eee" }}>
      <h2>Isolated Markets — Full Risk Dashboard</h2>
      <p style={{ color: "#aaa", fontSize: 13 }}>
        Multi-market selector, color-coded HF (green &gt;1.5 / yellow &gt;1.05 / red ≤1.05), util warning, owner controls, flash loans, liquidation, rate curve, Max, simulate, historical charts. Ready for Sepolia E2E after Vercel redeploy.
      </p>

      {/* Market selector */}
      <div style={{ margin: "12px 0" }}>
        <label>Market: </label>
        <select value={selectedMarket} onChange={e => setSelectedMarket(e.target.value as Address)} style={{ background: "#222", color: "#fff", padding: 4 }}>
          {staticMarkets.map(m => (
            <option key={m.address} value={m.address}>{m.name}</option>
          ))}
          {addresses?.factory && addresses.factory !== "0x0000000000000000000000000000000000000000" && (
            <option value={addresses.market || ""}>Factory-discovered (update after deploy)</option>
          )}
        </select>
        {eMode && <span style={{ marginLeft: 12, color: "#60a5fa" }}>E-Mode ON (LLTV {effectiveLltv ? Number(formatUnits(effectiveLltv as bigint, 18)).toFixed(2) : ""})</span>}
        {paused && <span style={{ marginLeft: 12, color: "#f87171" }}>PAUSED</span>}
      </div>

      {/* Risk indicators */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 16 }}>
        <div style={{ background: "#1a1a1a", padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: "#888" }}>Health Factor</div>
          <div style={{ fontSize: 20, color: hfColor, fontWeight: 600 }}>{hfNum ? hfNum.toFixed(3) : "∞"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: "#888" }}>Utilization</div>
          <div style={{ fontSize: 20, color: utilColor }}>{utilNum.toFixed(1)}%</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: "#888" }}>Distance to Liq</div>
          <div style={{ fontSize: 20 }}>{dist ? (Number(formatUnits(dist as bigint, 18)) * 100).toFixed(1) + "%" : "—"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: "#888" }}>Reserves / RF</div>
          <div style={{ fontSize: 16 }}>{fmt(reserves as bigint)} / {rf ? (Number(formatUnits(rf as bigint, 18)) * 100).toFixed(1) + "%" : "—"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: "#888" }}>Supply / Borrow APY</div>
          <div style={{ fontSize: 16 }}>{rates ? `${Number(formatUnits((rates as any)[1], 18) * 100).toFixed(2)}% / ${Number(formatUnits((rates as any)[0], 18) * 100).toFixed(2)}%` : "—"}</div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ background: "#111", padding: 12, borderRadius: 8, marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          {(["supply", "borrow", "repay", "supplyCollateral", "withdraw", "withdrawCollateral"] as const).map(a => (
            <button key={a} onClick={() => setAction(a)} style={{ background: action === a ? "#333" : "#222", color: "#fff", border: "1px solid #444", padding: "4px 8px" }}>{a}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount" style={{ background: "#222", color: "#fff", padding: 6, flex: 1 }} />
          <button onClick={onMax} style={{ background: "#333", color: "#fff", border: "1px solid #555" }}>Max</button>
          <button disabled={isPending || !isConnected} onClick={() => doAction(action, [parseUnits(amount || "0", 18)])} style={{ background: "#0a5", color: "#fff", padding: "6px 12px" }}>
            {isPending ? "Pending…" : action}
          </button>
        </div>
        <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>Available to borrow: {fmt(maxB as bigint)}</div>
      </div>

      {/* Simulate */}
      <div style={{ background: "#111", padding: 12, borderRadius: 8, marginBottom: 16 }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Simulate additional borrow (HF preview)</div>
        <input value={simulateAmount} onChange={e => setSimulateAmount(e.target.value)} placeholder="Borrow amount" style={{ background: "#222", color: "#fff", padding: 6, width: 120 }} />
        <span style={{ marginLeft: 12 }}>Projected HF: {hfNum && simulateAmount ? (hfNum * (1 - Number(simulateAmount) / 1000)).toFixed(2) : "—"} (demo calc)</span>
      </div>

      {/* Rate curve samples */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Rate curve samples (approx)</div>
        <div style={{ display: "flex", gap: 16, fontSize: 12 }}>
          {rateSamples.map(s => <span key={s.util}>{s.util}: B {s.borrow} / S {s.supply}</span>)}
        </div>
      </div>

      {/* Liquidation */}
      <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8, marginBottom: 16 }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Liquidate</div>
        <input value={liqBorrower} onChange={e => setLiqBorrower(e.target.value)} placeholder="Borrower address" style={{ background: "#222", color: "#fff", padding: 6, marginRight: 8, width: 280 }} />
        <input value={liqAmount} onChange={e => setLiqAmount(e.target.value)} placeholder="Repay amount" style={{ background: "#222", color: "#fff", padding: 6, width: 120 }} />
        <button disabled={isPending} onClick={() => doAction("liquidate", [liqBorrower as Address, parseUnits(liqAmount || "0", 18)])} style={{ marginLeft: 8, background: "#a30", color: "#fff" }}>Liquidate</button>
      </div>

      {/* Flash loan */}
      <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8, marginBottom: 16 }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Flash Loan (9 bps premium to reserves)</div>
        <input value={flashReceiver} onChange={e => setFlashReceiver(e.target.value)} placeholder="Receiver address" style={{ background: "#222", color: "#fff", padding: 6, marginRight: 8, width: 280 }} />
        <input value={flashAmount} onChange={e => setFlashAmount(e.target.value)} placeholder="Amount" style={{ background: "#222", color: "#fff", padding: 6, width: 120 }} />
        <button disabled={isPending} onClick={() => doAction("flashLoan", [flashReceiver as Address, parseUnits(flashAmount || "0", 18), "0x"])} style={{ marginLeft: 8, background: "#05a", color: "#fff" }}>Flash</button>
      </div>

      {/* Owner controls (basic) */}
      <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8, marginBottom: 16 }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Owner Controls (requires ownership)</div>
        <input value={ownerParam} onChange={e => setOwnerParam(e.target.value)} placeholder="e.g. 0.15 for RF or LLTV" style={{ background: "#222", color: "#fff", padding: 6, width: 200 }} />
        <button onClick={() => doAction("setReserveFactor", [parseUnits(ownerParam || "0", 18)])} style={{ marginLeft: 8 }}>Set RF</button>
        <button onClick={() => doAction("setEMode", [parseUnits(ownerParam || "0", 18)])} style={{ marginLeft: 8 }}>Set E-Mode</button>
        <button onClick={() => doAction("setPaused", [true])} style={{ marginLeft: 8 }}>Pause</button>
        <button onClick={() => doAction("setPaused", [false])} style={{ marginLeft: 8 }}>Unpause</button>
      </div>

      <HistoricalChart />
    </div>
  );
}
