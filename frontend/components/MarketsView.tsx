"use client";

import { useState, useEffect, useMemo } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId, usePublicClient } from "wagmi";
import { parseUnits, formatUnits, type Address, isAddress } from "viem";
import { MATRIX_MARKET_ABI, MATRIX_FACTORY_ABI, MATRIX_TIMELOCK_ABI } from "../config/contracts";
import { getAddresses } from "../config/addresses";
import { getMarketsForChain } from "../config/markets";
import HistoricalChart from "./HistoricalChart";

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  const { address } = useAccount();
  const chainId = useChainId();
  const addresses = getAddresses(chainId);
  const staticMarkets = getMarketsForChain(chainId);
  const [selectedMarket, setSelectedMarket] = useState<Address>(staticMarkets[0]?.address || addresses?.market || ZERO);
  const [amount, setAmount] = useState("");
  const [action, setAction] = useState<"supply" | "borrow" | "repay" | "supplyCollateral" | "withdraw" | "withdrawCollateral">("supply");
  const [liqBorrower, setLiqBorrower] = useState("");
  const [liqAmount, setLiqAmount] = useState("");
  const [flashReceiver, setFlashReceiver] = useState("");
  const [flashAmount, setFlashAmount] = useState("");
  const [ownerParam, setOwnerParam] = useState("");
  const [simulateAmount, setSimulateAmount] = useState("");
  const [marketSymbols, setMarketSymbols] = useState<Record<string, { loan: string; coll: string }>>({});

  const publicClient = usePublicClient();
  const factory = addresses?.factory && addresses.factory !== ZERO ? addresses.factory : undefined;
  const timelock = addresses?.timelock && addresses.timelock !== ZERO ? addresses.timelock : undefined;

  const { data: deployedMarkets } = useReadContract({
    address: factory,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getDeployedMarkets",
  });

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
  const { data: availLiq } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "availableLiquidity" });
  const { data: selectedSymbols } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getSymbols" });
  const { data: userSupply } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "userSupplyAssets", args: address ? [address] : undefined });
  const { data: userBorrow } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "userBorrowAssets", args: address ? [address] : undefined });
  const { data: userColl } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "collateralBalance", args: address ? [address] : undefined });
  const { data: closeFactor } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getCloseFactor", args: address ? [address] : undefined });

  // Real rate samples at fixed util points
  const { data: rates0 } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getRatesAtUtilization", args: [0n] });
  const { data: rates50 } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getRatesAtUtilization", args: [parseUnits("0.5", 18)] });
  const { data: rates80 } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getRatesAtUtilization", args: [parseUnits("0.8", 18)] });
  const { data: rates95 } = useReadContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: "getRatesAtUtilization", args: [parseUnits("0.95", 18)] });

  // Fetch symbols for all factory-discovered markets
  useEffect(() => {
    if (!publicClient || !deployedMarkets || !Array.isArray(deployedMarkets)) return;
    const markets = deployedMarkets as Address[];
    (async () => {
      const updates: Record<string, { loan: string; coll: string }> = {};
      for (const m of markets) {
        if (marketSymbols[m.toLowerCase()]) continue;
        try {
          const result = await publicClient.readContract({
            address: m,
            abi: MATRIX_MARKET_ABI,
            functionName: "getSymbols",
          });
          const [loan, coll] = result as [string, string];
          updates[m.toLowerCase()] = { loan, coll };
        } catch {
          updates[m.toLowerCase()] = { loan: "?", coll: "?" };
        }
      }
      if (Object.keys(updates).length) {
        setMarketSymbols(prev => ({ ...prev, ...updates }));
      }
    })();
  }, [publicClient, deployedMarkets, marketSymbols]);

  const hfNum = hf ? Number(formatUnits(hf as bigint, 18)) : 0;
  const utilNum = util ? Number(formatUnits(util as bigint, 18)) * 100 : 0;
  const hfColor = hfNum > 1.5 ? "#4ade80" : hfNum > 1.05 ? "#fbbf24" : "#f87171";
  const utilColor = utilNum > 80 ? "#f87171" : "#4ade80";

  const fmt = (v?: bigint) => v ? Number(formatUnits(v, 18)).toFixed(4) : "0";

  const flashAmtWei = parseUnits(flashAmount || "0", 18);
  const flashPremium = (flashAmtWei * 9n) / 10000n;
  const flashPremiumFmt = Number(formatUnits(flashPremium, 18)).toFixed(6);
  const flashTotalFmt = Number(formatUnits(flashAmtWei + flashPremium, 18)).toFixed(6);
  const flashReceiverValid = isAddress(flashReceiver);
  const flashExceedsLiq = availLiq ? flashAmtWei > (availLiq as bigint) : false;

  const doAction = (fn: string, args: any[]) => {
    if (!address) return;
    writeContract({ address: market, abi: MATRIX_MARKET_ABI, functionName: fn as any, args, account: address });
  };

  const doTimelock = (fn: string, args: any[]) => {
    if (!address || !timelock) return;
    writeContract({ address: timelock, abi: MATRIX_TIMELOCK_ABI, functionName: fn as any, args, account: address });
  };

  const onMax = () => {
    if (action === "borrow" && maxB) setAmount(formatUnits(maxB as bigint, 18));
    else if (action === "repay" && userBorrow) setAmount(formatUnits(userBorrow as bigint, 18));
    else if (action === "withdraw" && userSupply) setAmount(formatUnits(userSupply as bigint, 18));
    else if (action === "withdrawCollateral" && userColl) setAmount(formatUnits(userColl as bigint, 18));
    else if (action === "supply" || action === "supplyCollateral") setAmount("1000"); // demo; real would need wallet balance
  };

  const rateSamples = useMemo(() => {
    const samples = [
      { util: "0%", data: rates0 },
      { util: "50%", data: rates50 },
      { util: "80%", data: rates80 },
      { util: "95%", data: rates95 },
    ];
    return samples.map(s => {
      if (!s.data) return { util: s.util, borrow: "—", supply: "—" };
      const [br, sr] = s.data as [bigint, bigint];
      const bApy = Number(formatUnits(br * 365n * 24n * 3600n, 18)) * 100;
      const sApy = Number(formatUnits(sr * 365n * 24n * 3600n, 18)) * 100;
      return { util: s.util, borrow: bApy.toFixed(2) + "%", supply: sApy.toFixed(2) + "%" };
    });
  }, [rates0, rates50, rates80, rates95]);

  const projectedHF = useMemo(() => {
    if (!hfNum || !simulateAmount || !userBorrow || Number(simulateAmount) <= 0) return null;
    const extra = Number(simulateAmount);
    const currentDebt = Number(formatUnits(userBorrow as bigint, 18));
    if (currentDebt + extra <= 0) return hfNum;
    // Approximate: HF scales inversely with debt (assuming constant collateral value)
    return hfNum * (currentDebt / (currentDebt + extra));
  }, [hfNum, simulateAmount, userBorrow]);

  const allMarkets = useMemo(() => {
    const list = [...staticMarkets];
    if (deployedMarkets && Array.isArray(deployedMarkets)) {
      (deployedMarkets as Address[]).forEach((m) => {
        if (!list.find(x => x.address.toLowerCase() === m.toLowerCase())) {
          const sym = marketSymbols[m.toLowerCase()];
          const name = sym && sym.loan !== "?" ? `${sym.loan} / ${sym.coll}` : `Factory ${m.slice(0, 6)}...${m.slice(-4)}`;
          list.push({ address: m, name, loanSymbol: sym?.loan || "?", collateralSymbol: sym?.coll || "?", lltv: 0 });
        }
      });
    }
    return list;
  }, [staticMarkets, deployedMarkets, marketSymbols]);

  const selectedName = selectedSymbols
    ? `${(selectedSymbols as any)[0]} / ${(selectedSymbols as any)[1]}`
    : allMarkets.find(m => m.address.toLowerCase() === market.toLowerCase())?.name || market.slice(0, 8);

  return (
    <div style={{ padding: 16, color: "#eee" }}>
      <h2>Isolated Markets — Full Risk Dashboard</h2>
      <p style={{ color: "#aaa", fontSize: 13 }}>
        Multi-market selector with dynamic factory symbols, color-coded HF/util + risk warning banner, flash loans (premium + total repay + liquidity check), Timelock queue helpers, liquidation, live rate curve samples, position-aware Max, improved HF simulate, historical charts + close factor. Ready for Sepolia multi-market E2E after Vercel redeploy and factory address update.
      </p>

      {/* Market selector */}
      <div style={{ margin: "12px 0" }}>
        <label>Market: </label>
        <select value={selectedMarket} onChange={e => setSelectedMarket(e.target.value as Address)} style={{ background: "#222", color: "#fff", padding: 4 }}>
          {allMarkets.map(m => (
            <option key={m.address} value={m.address}>{m.name}</option>
          ))}
        </select>
        <span style={{ marginLeft: 12, color: "#60a5fa", fontSize: 12 }}>Selected: {selectedName}</span>
        {factory && <span style={{ marginLeft: 12, color: "#60a5fa", fontSize: 12 }}>Factory: {factory.slice(0, 6)}... ({(deployedMarkets as any)?.length || 0} discovered)</span>}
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
        <div style={{ background: "#1a1a1a", padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: "#888" }}>Available Liquidity</div>
          <div style={{ fontSize: 16 }}>{fmt(availLiq as bigint)}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: "#888" }}>Close Factor</div>
          <div style={{ fontSize: 16 }}>{closeFactor ? (Number(formatUnits(closeFactor as bigint, 18)) * 100).toFixed(0) + "%" : "—"}</div>
        </div>
      </div>

      {/* Risk warning banner */}
      {(hfNum > 0 && hfNum < 1.2) || utilNum > 85 ? (
        <div style={{ background: hfNum < 1.05 ? "#7f1d1d" : "#78350f", padding: 10, borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
          {hfNum < 1.05 && "⚠️ Critical: Health Factor below 1.05 — liquidation risk high. "}
          {hfNum >= 1.05 && hfNum < 1.2 && "⚠️ Caution: Health Factor below 1.2. "}
          {utilNum > 85 && "High utilization (>85%) — borrowing may be constrained by the 95% cap."}
        </div>
      ) : null}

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
        <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>
          Available to borrow: {fmt(maxB as bigint)} · Your supply: {fmt(userSupply as bigint)} · Debt: {fmt(userBorrow as bigint)} · Coll: {fmt(userColl as bigint)}
        </div>
      </div>

      {/* Simulate */}
      <div style={{ background: "#111", padding: 12, borderRadius: 8, marginBottom: 16 }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Simulate additional borrow (HF preview — inverse to debt)</div>
        <input value={simulateAmount} onChange={e => setSimulateAmount(e.target.value)} placeholder="Borrow amount" style={{ background: "#222", color: "#fff", padding: 6, width: 120 }} />
        <span style={{ marginLeft: 12 }}>Projected HF: {projectedHF !== null ? projectedHF.toFixed(2) : "—"}</span>
      </div>

      {/* Rate curve samples */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Rate curve samples (live from getRatesAtUtilization)</div>
        <div style={{ display: "flex", gap: 16, fontSize: 12, flexWrap: "wrap" }}>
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
        <input value={flashReceiver} onChange={e => setFlashReceiver(e.target.value)} placeholder="Receiver address (must implement onFlashLoan)" style={{ background: "#222", color: "#fff", padding: 6, marginRight: 8, width: 320 }} />
        <input value={flashAmount} onChange={e => setFlashAmount(e.target.value)} placeholder="Amount" style={{ background: "#222", color: "#fff", padding: 6, width: 120 }} />
        <button
          disabled={isPending || !flashReceiverValid || flashAmtWei === 0n || flashExceedsLiq}
          onClick={() => doAction("flashLoan", [flashReceiver as Address, flashAmtWei, "0x"])}
          style={{ marginLeft: 8, background: flashReceiverValid && !flashExceedsLiq ? "#05a" : "#555", color: "#fff" }}
        >
          Flash
        </button>
        <div style={{ fontSize: 12, color: flashExceedsLiq ? "#f87171" : "#aaa", marginTop: 6 }}>
          Premium: {flashPremiumFmt} · Total to repay: {flashTotalFmt} · Available liquidity: {fmt(availLiq as bigint)}
          {flashExceedsLiq && " · Exceeds available liquidity"}
          <br />
          Receiver must implement onFlashLoan(address,uint256,uint256,bytes) and approve the market for amount + premium.
        </div>
      </div>

      {/* Owner controls (basic) */}
      <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8, marginBottom: 16 }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Owner Controls (direct — use when market is owned by EOA; for Timelock see below)</div>
        <input value={ownerParam} onChange={e => setOwnerParam(e.target.value)} placeholder="e.g. 0.15 for RF or LLTV" style={{ background: "#222", color: "#fff", padding: 6, width: 200 }} />
        <button onClick={() => doAction("setReserveFactor", [parseUnits(ownerParam || "0", 18)])} style={{ marginLeft: 8 }}>Set RF</button>
        <button onClick={() => doAction("setEMode", [parseUnits(ownerParam || "0", 18)])} style={{ marginLeft: 8 }}>Set E-Mode</button>
        <button onClick={() => doAction("setPaused", [true])} style={{ marginLeft: 8 }}>Pause</button>
        <button onClick={() => doAction("setPaused", [false])} style={{ marginLeft: 8 }}>Unpause</button>
      </div>

      {/* Timelock queue helpers */}
      {timelock && (
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8, marginBottom: 16 }}>
          <div style={{ fontSize: 13, marginBottom: 6 }}>Timelock Queue Helpers (market ownership must be transferred to Timelock)</div>
          <div style={{ fontSize: 12, color: "#60a5fa", marginBottom: 6 }}>Timelock: {timelock.slice(0, 6)}...{timelock.slice(-4)} · Delay enforced on-chain</div>
          <input value={ownerParam} onChange={e => setOwnerParam(e.target.value)} placeholder="RF / LLTV / etc (WAD)" style={{ background: "#222", color: "#fff", padding: 6, width: 180 }} />
          <button onClick={() => doTimelock("queueSetReserveFactor", [market, parseUnits(ownerParam || "0", 18)])} style={{ marginLeft: 8 }}>Queue RF</button>
          <button onClick={() => doTimelock("queueSetEMode", [market, parseUnits(ownerParam || "0", 18)])} style={{ marginLeft: 8 }}>Queue E-Mode</button>
          <button onClick={() => doTimelock("queueSetPaused", [market, true])} style={{ marginLeft: 8 }}>Queue Pause</button>
          <div style={{ fontSize: 11, color: "#888", marginTop: 6 }}>After delay, call execute(id) from any address. See docs/TIMELOCK-FRONTEND.md and TIMELOCK-EXAMPLES.md.</div>
        </div>
      )}

      <HistoricalChart />
    </div>
  );
}
