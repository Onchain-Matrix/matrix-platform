"use client";

import { useEffect, useState, useMemo } from "react";
import { useAccount, useChainId, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseUnits, formatUnits, isAddress } from "viem";
import { MATRIX_MARKET_ABI, MATRIX_FACTORY_ABI, MATRIX_TIMELOCK_ABI } from "../config/contracts";
import { getAddresses } from "../config/addresses";
import HistoricalChart from "./HistoricalChart";

interface MarketsViewProps {
  isConnected: boolean;
}

export default function MarketsView({ isConnected }: MarketsViewProps) {
  const { address } = useAccount();
  const chainId = useChainId();
  const addrs = getAddresses(chainId);
  const primaryMarket = addrs?.market || "0x0000000000000000000000000000000000000000";
  const factory = addrs?.factory || "0x0000000000000000000000000000000000000000";
  const timelock = addrs?.timelock || "0x0000000000000000000000000000000000000000";

  const [selectedMarket, setSelectedMarket] = useState(primaryMarket);
  const [amount, setAmount] = useState("");
  const [flashReceiver, setFlashReceiver] = useState("");
  const [flashAmount, setFlashAmount] = useState("");
  const [liqBorrower, setLiqBorrower] = useState("");
  const [liqAmount, setLiqAmount] = useState("");
  const [simBorrow, setSimBorrow] = useState("");
  const [factoryMarkets, setFactoryMarkets] = useState<string[]>([]);
  const [marketSymbols, setMarketSymbols] = useState<Record<string, string>>({});
  const [overview, setOverview] = useState<any>(null);

  // Dynamic factory discovery
  const { data: deployed } = useReadContract({
    address: factory as `0x${string}`,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getDeployedMarkets",
    query: { enabled: factory !== "0x0000000000000000000000000000000000000000" },
  });

  // Batch symbols for efficient labeling
  const { data: allSymbols } = useReadContract({
    address: factory as `0x${string}`,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getAllMarketSymbols",
    query: { enabled: factory !== "0x0000000000000000000000000000000000000000" },
  });

  useEffect(() => {
    if (deployed && Array.isArray(deployed)) {
      const list = [primaryMarket, ...deployed.filter((m: string) => m !== primaryMarket)];
      setFactoryMarkets(list);
      if (!list.includes(selectedMarket)) setSelectedMarket(list[0] || primaryMarket);

      // Map symbols from batch call
      const syms: Record<string, string> = {};
      if (allSymbols && Array.isArray(allSymbols[0]) && allSymbols[0].length === deployed.length) {
        deployed.forEach((m: string, i: number) => {
          const loanS = allSymbols[0][i] || "Loan";
          const collS = allSymbols[1]?.[i] || "Coll";
          syms[m] = `${loanS} / ${collS}`;
        });
      }
      // Fallback for primary if not in factory list
      if (!syms[primaryMarket]) syms[primaryMarket] = "USDC / RWA";
      setMarketSymbols(syms);
    } else {
      setFactoryMarkets([primaryMarket]);
      setMarketSymbols({ [primaryMarket]: "USDC / RWA" });
    }
  }, [deployed, allSymbols, primaryMarket]);

  // Batch overview from factory
  const { data: allInfo } = useReadContract({
    address: factory as `0x${string}`,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getAllMarketsFullInfo",
    query: { enabled: factory !== "0x0000000000000000000000000000000000000000" },
  });

  useEffect(() => {
    if (allInfo) setOverview(allInfo);
  }, [allInfo]);

  // Aggregate reserves
  const { data: aggReserves } = useReadContract({
    address: factory as `0x${string}`,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getAggregateReserves",
    query: { enabled: factory !== "0x0000000000000000000000000000000000000000" },
  });

  // Selected market reads
  const { data: util } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getUtilization" });
  const { data: hf } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "healthFactor", args: [address || "0x0000000000000000000000000000000000000000"] });
  const { data: closeFactor } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getCloseFactor", args: [address || "0x0000000000000000000000000000000000000000"] });
  const { data: availLiq } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "availableLiquidity" });
  const { data: userSupply } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "userSupplyAssets", args: [address || "0x0000000000000000000000000000000000000000"] });
  const { data: userBorrow } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "userBorrowAssets", args: [address || "0x0000000000000000000000000000000000000000"] });
  const { data: collBal } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "collateralBalance", args: [address || "0x0000000000000000000000000000000000000000"] });
  const { data: rates } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getAnnualizedRates" });
  const { data: eMode } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "eModeEnabled" });
  const { data: rf } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "reserveFactor" });
  const { data: reserves } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "protocolReserves" });
  const { data: paused } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "paused" });
  const { data: owner } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "owner" });
  const { data: availBorrow } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getAvailableToBorrow", args: [address || "0x0000000000000000000000000000000000000000"] });
  const { data: distToLiq } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getDistanceToLiquidation", args: [address || "0x0000000000000000000000000000000000000000"] });
  const { data: supplyCap } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "supplyCap" });
  const { data: borrowCap } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "borrowCap" });
  const { data: debtCeiling } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "debtCeiling" });
  const { data: liqIncentive } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "liquidationIncentive" });

  // Rate curve samples
  const { data: rate0 } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getRatesAtUtilization", args: [0n] });
  const { data: rate50 } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getRatesAtUtilization", args: [500000000000000000n] });
  const { data: rate80 } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getRatesAtUtilization", args: [800000000000000000n] });
  const { data: rate95 } = useReadContract({ address: selectedMarket as `0x${string}`, abi: MATRIX_MARKET_ABI, functionName: "getRatesAtUtilization", args: [950000000000000000n] });

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const hfNum = hf ? Number(hf) / 1e18 : Infinity;
  const utilNum = util ? Number(util) / 1e18 : 0;
  const distNum = distToLiq ? Number(distToLiq) / 1e18 : 0;
  const hfColor = hfNum > 1.5 ? "#4ade80" : hfNum > 1.05 ? "#fbbf24" : "#f87171";
  const utilColor = utilNum > 0.85 ? "#f87171" : utilNum > 0.6 ? "#fbbf24" : "#4ade80";
  const warning = hfNum < 1.2 || utilNum > 0.85;

  const flashPremium = flashAmount ? (BigInt(Math.floor(Number(flashAmount) * 1e6)) * 9n) / 10000n : 0n;
  const flashTotal = flashAmount ? BigInt(Math.floor(Number(flashAmount) * 1e6)) + flashPremium : 0n;
  const canFlash = flashReceiver && isAddress(flashReceiver) && flashAmount && availLiq && BigInt(Math.floor(Number(flashAmount) * 1e6)) <= (availLiq as bigint);

  const handleAction = (fn: string, args: any[]) => {
    if (!isConnected || !selectedMarket) return;
    writeContract({
      address: selectedMarket as `0x${string}`,
      abi: MATRIX_MARKET_ABI,
      functionName: fn,
      args,
    });
  };

  const handleMax = (type: "supply" | "borrow" | "repay" | "coll") => {
    if (type === "supply") setAmount(userSupply ? formatUnits(userSupply as bigint, 6) : "0");
    if (type === "borrow") setAmount(availBorrow ? formatUnits(availBorrow as bigint, 6) : "0");
    if (type === "repay") setAmount(userBorrow ? formatUnits(userBorrow as bigint, 6) : "0");
    if (type === "coll") setAmount(collBal ? formatUnits(collBal as bigint, 18) : "0");
  };

  const projectedHF = useMemo(() => {
    if (!simBorrow || !hf || Number(hf) > 1e30) return hfNum;
    const extra = Number(simBorrow);
    const currentDebt = userBorrow ? Number(formatUnits(userBorrow as bigint, 6)) : 0;
    const newDebt = currentDebt + extra;
    if (newDebt === 0) return Infinity;
    return (hfNum * currentDebt) / newDebt;
  }, [simBorrow, hf, userBorrow, hfNum]);

  const formatCap = (val: bigint | undefined) => val && val > 0n ? formatUnits(val, 6) : "unlimited";

  return (
    <div style={{ padding: 16, color: "#eee", fontFamily: "system-ui" }}>
      <h2>Isolated Markets — Risk Dashboard</h2>

      {warning && (
        <div style={{ background: hfNum <= 1.05 ? "#7f1d1d" : "#78350f", padding: 12, borderRadius: 8, marginBottom: 16 }}>
          <strong>Risk Warning:</strong> Health Factor {hfNum.toFixed(2)} or Utilization {(utilNum * 100).toFixed(1)}% requires attention.
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <label>Market: </label>
        <select value={selectedMarket} onChange={(e) => setSelectedMarket(e.target.value)} style={{ background: "#222", color: "#fff", padding: 8 }}>
          {factoryMarkets.map((m) => (
            <option key={m} value={m}>{marketSymbols[m] || m.slice(0, 10)}... {eMode ? "(e-mode)" : ""}</option>
          ))}
        </select>
        {paused && <span style={{ color: "#f87171", marginLeft: 8 }}>PAUSED</span>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 16 }}>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Health Factor</div>
          <div style={{ color: hfColor, fontSize: 20, fontWeight: 600 }}>{hfNum === Infinity ? "\u221e" : hfNum.toFixed(3)}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Utilization</div>
          <div style={{ color: utilColor, fontSize: 20 }}>{(utilNum * 100).toFixed(1)}%</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Close Factor</div>
          <div>{closeFactor ? (Number(closeFactor) / 1e18 * 100).toFixed(0) + "%" : "\u2014"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Reserve Factor</div>
          <div>{rf ? (Number(rf) / 1e18 * 100).toFixed(1) + "%" : "\u2014"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Protocol Reserves</div>
          <div>{reserves ? formatUnits(reserves as bigint, 6) : "0"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Available Liquidity</div>
          <div>{availLiq ? formatUnits(availLiq as bigint, 6) : "0"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Available to Borrow</div>
          <div>{availBorrow ? formatUnits(availBorrow as bigint, 6) : "0"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Distance to Liq</div>
          <div>{distNum > 0 ? (distNum * 100).toFixed(1) + "%" : "0%"}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Supply Cap</div>
          <div>{formatCap(supplyCap as bigint | undefined)}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Borrow Cap</div>
          <div>{formatCap(borrowCap as bigint | undefined)}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Debt Ceiling</div>
          <div>{formatCap(debtCeiling as bigint | undefined)}</div>
        </div>
        <div style={{ background: "#1a1a1a", padding: 12, borderRadius: 8 }}>
          <div>Liq Incentive</div>
          <div>{liqIncentive ? ((Number(liqIncentive) / 1e18 - 1) * 100).toFixed(1) + "%" : "\u2014"}</div>
        </div>
      </div>

      {aggReserves !== undefined && (
        <div style={{ marginBottom: 8, fontSize: 13, color: "#aaa" }}>
          Aggregate Protocol Reserves (all markets): {formatUnits(aggReserves as bigint, 6)}
        </div>
      )}

      {overview && Array.isArray(overview[0]) && overview[0].length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <h3>Multi-Market Overview</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
            {overview[0].map((m: string, i: number) => {
              const eModeOn = overview[5]?.[i];
              const rfVal = overview[6]?.[i] ? Number(overview[6][i]) / 1e18 * 100 : 0;
              const reservesVal = overview[10]?.[i] ? formatUnits(overview[10][i] as bigint, 6) : "0";
              const pausedM = overview[11]?.[i];
              const effLltv = overview[4]?.[i] ? (Number(overview[4][i]) / 1e18 * 100).toFixed(0) + "%" : "—";
              const sym = marketSymbols[m] || m.slice(0, 8) + "...";
              const capInfo = overview[7]?.[i] && overview[7][i] > 0n ? `SCap ${formatUnits(overview[7][i] as bigint, 6)}` : "";
              return (
                <div key={m} style={{ background: pausedM ? "#3f1f1f" : "#1a1a1a", padding: 12, borderRadius: 8, border: selectedMarket === m ? "1px solid #4ade80" : "1px solid #333", cursor: "pointer" }} onClick={() => setSelectedMarket(m)}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{sym} {eModeOn ? "(e-mode)" : ""}</div>
                  <div style={{ fontSize: 12, color: "#aaa" }}>LLTV: {effLltv} · RF: {rfVal.toFixed(1)}% {capInfo}</div>
                  <div style={{ fontSize: 12 }}>Reserves: {reservesVal} {pausedM ? "· PAUSED" : ""}</div>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>Click a card to select. Symbols from getAllMarketSymbols. Full info from getAllMarketsFullInfo.</div>
        </div>
      )}

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
        <div>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" style={{ padding: 8, background: "#222", color: "#fff", border: "1px solid #444" }} />
          <button onClick={() => handleMax("supply")} style={{ marginLeft: 4 }}>Max Supply</button>
          <button onClick={() => handleMax("borrow")} style={{ marginLeft: 4 }}>Max Borrow</button>
          <button onClick={() => handleMax("repay")} style={{ marginLeft: 4 }}>Max Repay</button>
        </div>
        <button disabled={isPending || !isConnected} onClick={() => handleAction("supply", [parseUnits(amount || "0", 6)])}>Supply</button>
        <button disabled={isPending || !isConnected} onClick={() => handleAction("borrow", [parseUnits(amount || "0", 6)])}>Borrow</button>
        <button disabled={isPending || !isConnected} onClick={() => handleAction("repay", [parseUnits(amount || "0", 6)])}>Repay</button>
        <button disabled={isPending || !isConnected} onClick={() => handleAction("supplyCollateral", [parseUnits(amount || "0", 18)])}>Supply Coll</button>
        <button disabled={isPending || !isConnected} onClick={() => handleAction("withdrawCollateral", [parseUnits(amount || "0", 18)])}>Withdraw Coll</button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <h4>HF Simulate (additional borrow)</h4>
        <input value={simBorrow} onChange={(e) => setSimBorrow(e.target.value)} placeholder="Extra borrow" style={{ padding: 8, background: "#222", color: "#fff" }} />
        <span style={{ marginLeft: 8, color: projectedHF < 1.1 ? "#f87171" : "#4ade80" }}>Projected HF: {projectedHF === Infinity ? "\u221e" : projectedHF.toFixed(2)}</span>
      </div>

      <div style={{ marginBottom: 16 }}>
        <h4>Live Rate Curve Samples (annualized approx)</h4>
        <div>0%: {rate0 ? (Number(rate0[0]) * 365 * 86400 / 1e18 * 100).toFixed(2) + "% borrow" : "\u2014"}</div>
        <div>50%: {rate50 ? (Number(rate50[0]) * 365 * 86400 / 1e18 * 100).toFixed(2) + "%" : "\u2014"}</div>
        <div>80%: {rate80 ? (Number(rate80[0]) * 365 * 86400 / 1e18 * 100).toFixed(2) + "%" : "\u2014"}</div>
        <div>95%: {rate95 ? (Number(rate95[0]) * 365 * 86400 / 1e18 * 100).toFixed(2) + "%" : "\u2014"}</div>
      </div>

      <HistoricalChart />

      <div style={{ marginTop: 24, padding: 12, background: "#1a1a1a", borderRadius: 8 }}>
        <h4>Flash Loan</h4>
        <input value={flashReceiver} onChange={(e) => setFlashReceiver(e.target.value)} placeholder="Receiver (must implement onFlashLoan)" style={{ padding: 8, width: 300, background: "#222", color: "#fff", marginRight: 8 }} />
        <input value={flashAmount} onChange={(e) => setFlashAmount(e.target.value)} placeholder="Amount" style={{ padding: 8, background: "#222", color: "#fff" }} />
        <div style={{ fontSize: 12, marginTop: 4 }}>
          Premium approx {formatUnits(flashPremium, 6)} · Total repay approx {formatUnits(flashTotal, 6)} · 
          {canFlash ? <span style={{ color: "#4ade80" }}> Liquidity OK</span> : <span style={{ color: "#f87171" }}> Check liquidity / address</span>}
          <br />Receiver must implement onFlashLoan(address,uint256,uint256,bytes) and approve the market for amount + premium.
        </div>
        <button disabled={!canFlash || isPending} onClick={() => handleAction("flashLoan", [flashReceiver, parseUnits(flashAmount || "0", 6), "0x"])}>Execute Flash</button>
      </div>

      <div style={{ marginTop: 16, padding: 12, background: "#1a1a1a", borderRadius: 8 }}>
        <h4>Liquidation</h4>
        <input value={liqBorrower} onChange={(e) => setLiqBorrower(e.target.value)} placeholder="Borrower" style={{ padding: 8, background: "#222", color: "#fff", marginRight: 8 }} />
        <input value={liqAmount} onChange={(e) => setLiqAmount(e.target.value)} placeholder="Repay amount" style={{ padding: 8, background: "#222", color: "#fff" }} />
        <button disabled={isPending || !isConnected} onClick={() => handleAction("liquidate", [liqBorrower, parseUnits(liqAmount || "0", 6)])}>Liquidate</button>
      </div>

      {timelock !== "0x0000000000000000000000000000000000000000" && owner === timelock && (
        <div style={{ marginTop: 16, padding: 12, background: "#111", border: "1px solid #333", borderRadius: 8 }}>
          <h4>Timelock Queue Helpers (owner is Timelock)</h4>
          <p style={{ fontSize: 12 }}>Queue risk parameter changes. Delay enforced on-chain. Execute after delay via Timelock contract.</p>
          <button onClick={() => writeContract({ address: timelock as `0x${string}`, abi: MATRIX_TIMELOCK_ABI, functionName: "queueSetReserveFactor", args: [selectedMarket, parseUnits("0.15", 18)] })}>Queue RF 15%</button>
          <button onClick={() => writeContract({ address: timelock as `0x${string}`, abi: MATRIX_TIMELOCK_ABI, functionName: "queueSetEMode", args: [selectedMarket, parseUnits("0.85", 18)] })}>Queue E-Mode 85%</button>
          <button onClick={() => writeContract({ address: timelock as `0x${string}`, abi: MATRIX_TIMELOCK_ABI, functionName: "queueSetPaused", args: [selectedMarket, true] })}>Queue Pause</button>
          <button onClick={() => writeContract({ address: timelock as `0x${string}`, abi: MATRIX_TIMELOCK_ABI, functionName: "queueSetDebtCeiling", args: [selectedMarket, parseUnits("1000000", 6)] })}>Queue Debt Ceiling</button>
          <button onClick={() => writeContract({ address: timelock as `0x${string}`, abi: MATRIX_TIMELOCK_ABI, functionName: "queueSetLiquidationIncentive", args: [selectedMarket, parseUnits("1.08", 18)] })}>Queue Incentive 8%</button>
          <button onClick={() => writeContract({ address: timelock as `0x${string}`, abi: MATRIX_TIMELOCK_ABI, functionName: "queueSetCaps", args: [selectedMarket, parseUnits("5000000", 6), parseUnits("3000000", 6)] })}>Queue Caps</button>
          <button onClick={() => writeContract({ address: timelock as `0x${string}`, abi: MATRIX_TIMELOCK_ABI, functionName: "queueWithdrawReserves", args: [selectedMarket, address || "0x0000000000000000000000000000000000000000", parseUnits("100", 6)] })}>Queue Withdraw Reserves</button>
        </div>
      )}

      {isPending && <div>Confirm in wallet...</div>}
      {isConfirming && <div>Waiting for confirmation...</div>}
      {isSuccess && <div style={{ color: "#4ade80" }}>Transaction confirmed!</div>}
    </div>
  );
}
