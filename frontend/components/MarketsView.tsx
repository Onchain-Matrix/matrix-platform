use client;

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { MATRIX_MARKET_ABI, MATRIX_FACTORY_ABI } from "../config/contracts";
import { getAddresses } from "../config/addresses";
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
  const [flashAmount, setFlashAmount] = useState("");
  const [flashReceiver, setFlashReceiver] = useState("");
  const [liquidateBorrower, setLiquidateBorrower] = useState("");
  const [liquidateAmount, setLiquidateAmount] = useState("");
  const { address, chain, isConnected: wagmiConnected } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const chainId = wagmiConnected ? connectedChainId : preferredChainId;
  const { writeContract, isPending } = useWriteContract();

  const staticMarkets = getMarketsForChain(chainId);
  const addrs = getAddresses(chainId);
  const factoryAddr = addrs?.factory && addrs.factory !== "0x0000000000000000000000000000000000000000" ? addrs.factory : undefined;

  const { data: deployed } = useReadContract({
    address: factoryAddr,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getDeployedMarkets",
    query: { enabled: !!factoryAddr },
  });

  const dynamicMarkets = (deployed as `0x${string}`[] || []).map((addr, i) => ({
    address: addr,
    name: `Market ${i + 1} (factory)`,
    lltv: 8000,
    loanSymbol: "?",
    collateralSymbol: "?",
  }));

  const availableMarkets = [...staticMarkets, ...dynamicMarkets.filter(d => !staticMarkets.some(s => s.address.toLowerCase() === d.address.toLowerCase()))];
  const selectedMarket = availableMarkets[selectedMarketIndex] || availableMarkets[0];
  const market = selectedMarket?.address || "0x0000000000000000000000000000000000000000";

  const enabled = market !== "0x0000000000000000000000000000000000000000";

  const { data: snapshot } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getMarketSnapshot",
    query: { enabled },
  });

  const { data: details } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getMarketDetails",
    query: { enabled },
  });

  const { data: userPos } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getAccruedUserPosition",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: risk } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getRiskIndicators",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: distance } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getDistanceToLiquidation",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: closeFactor } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getCloseFactor",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: availableToBorrow } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getAvailableToBorrow",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address },
  });

  const { data: owner } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "owner",
    query: { enabled },
  });

  const { data: paused } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "paused",
    query: { enabled },
  });

  const { data: reserves } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "protocolReserves",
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

  const snap = snapshot as any;
  const det = details as any;
  const pos = userPos as any;
  const rsk = risk as any;

  const isOwner = address && owner && address.toLowerCase() === (owner as string).toLowerCase();

  const utilPct = snap ? (Number(formatUnits(snap[2], 18)) * 100).toFixed(1) : "—";
  const utilHeadroom = snap ? Math.max(0, 95 - Number(formatUnits(snap[2], 18)) * 100).toFixed(1) : "—";
  const supplyAPY = toAPY(snap?.[5]);
  const borrowAPY = toAPY(snap?.[4]);

  const distPct = distance ? (Number(formatUnits(distance as bigint, 18)) * 100).toFixed(1) : "—";
  const cfPct = closeFactor ? (Number(formatUnits(closeFactor as bigint, 18)) * 100).toFixed(0) : "—";

  const doAction = () => {
    if (!address || !chain || !amount || market === "0x0000000000000000000000000000000000000000") return;
    const value = parseUnits(amount, 18);
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: action,
      args: [value],
      account: address,
      chain,
    });
  };

  const doFlashLoan = () => {
    if (!address || !chain || !flashAmount || !flashReceiver || market === "0x0000000000000000000000000000000000000000") return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "flashLoan",
      args: [flashReceiver as `0x${string}`, parseUnits(flashAmount, 18), "0x"],
      account: address,
      chain,
    });
  };

  const doLiquidate = () => {
    if (!address || !chain || !liquidateBorrower || !liquidateAmount || market === "0x0000000000000000000000000000000000000000") return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "liquidate",
      args: [liquidateBorrower as `0x${string}`, parseUnits(liquidateAmount, 18)],
      account: address,
      chain,
    });
  };

  const doOwnerAction = (fn: string, args: any[]) => {
    if (!address || !chain || !isOwner) return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: fn as any,
      args,
      account: address,
      chain,
    });
  };

  const fillMax = () => {
    if (!pos || !snap) return;
    let max = "0";
    if (action === "supply") {
      max = snap[3] ? formatUnits(snap[3], 18) : "1000"; // avail liq or default
    } else if (action === "withdraw") {
      max = formatUnits(pos[0], 18);
    } else if (action === "borrow") {
      max = availableToBorrow ? formatUnits(availableToBorrow as bigint, 18) : formatUnits(pos[4], 18);
    } else if (action === "repay") {
      max = formatUnits(pos[1], 18);
    } else if (action === "supplyCollateral") {
      max = "1000"; // user would need balance; placeholder
    } else if (action === "withdrawCollateral") {
      max = formatUnits(pos[2], 18);
    }
    setAmount(max);
  };

  return (
    <div>
      <div className="section-header">
        <h2>Isolated Markets</h2>
        <p>Supply loan tokens to earn yield or borrow against collateral. Rates and risk metrics update live (positions include pending interest). Max button fills based on position and capacity (uses getAvailableToBorrow for borrow). Rate curve samples show rates at key utilizations. Historical charts track utilization and rates over time (auto-loads /snapshots.json). Liquidation UI available for testing unhealthy positions. Flash loans (9 bps), e-mode, owner controls, and multi-market discovery ready.</p>
      </div>

      {availableMarkets.length > 1 && (
        <div style={{ marginBottom: 16 }}>
          <label>Select Market: </label>
          <select value={selectedMarketIndex} onChange={(e) => setSelectedMarketIndex(Number(e.target.value))} style={{ padding: 8, background: "#111", color: "#fff", border: "1px solid #333" }}>
            {availableMarkets.map((m, i) => (
              <option key={m.address} value={i}>{m.name} ({m.address.slice(0, 6)}...)</option>
            ))}
          </select>
        </div>
      )}

      {det && (
        <div style={{ fontSize: 13, color: "#aaa", marginBottom: 8 }}>
          Pair: {det[2] || "?"} / {det[3] || "?"} · Effective LLTV: {(Number(det[5]) / 1e16).toFixed(2)}% · E-mode: {det[6] ? "ON" : "OFF"} · RF: {(Number(det[7]) / 1e16).toFixed(1)}%
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Market Stats</h3>
        <div>Supply APY: {supplyAPY}% · Borrow APY: {borrowAPY}% · Util: {utilPct}% · Headroom to 95%: {utilHeadroom}%</div>
        <div>Protocol Reserves: {reserves ? formatUnits(reserves as bigint, 18) : "—"}</div>
        <div>Status: {paused ? "PAUSED" : "Active"}</div>
        {snap && <div>Available Liquidity: {formatUnits(snap[3], 18)}</div>}
      </div>

      {address && pos && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>Your Position</h3>
          <div>Supplied: {formatUnits(pos[0], 18)} · Borrowed: {formatUnits(pos[1], 18)} · Collateral: {formatUnits(pos[2], 18)}</div>
          <div>Health Factor: {pos[3] === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? "∞" : (Number(formatUnits(pos[3], 18))).toFixed(3)}</div>
          <div>Max Borrow (HF): {formatUnits(pos[4], 18)}</div>
          <div>Available to Borrow (all constraints): {availableToBorrow ? formatUnits(availableToBorrow as bigint, 18) : "—"}</div>
          <div>Distance to Liquidation: {distPct}% · Close Factor: {cfPct}%</div>
          {rsk && (
            <div>
              Current LTV: {(Number(formatUnits(rsk[1], 18)) * 100).toFixed(2)}% · Liq Price: {formatUnits(rsk[2], 18)} · 
              {rsk[4] && <span style={{ color: "#f87171" }}> Low HF warning</span>}
              {rsk[5] && <span style={{ color: "#fbbf24" }}> High util warning</span>}
            </div>
          )}
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Rate Curve Samples</h3>
        <div style={{ fontSize: 13 }}>
          0% util: Supply {toAPY(rates0?.[1])} / Borrow {toAPY(rates0?.[0])}% · 
          50%: {toAPY(rates50?.[1])} / {toAPY(rates50?.[0])}% · 
          80%: {toAPY(rates80?.[1])} / {toAPY(rates80?.[0])}% · 
          95%: {toAPY(rates95?.[1])} / {toAPY(rates95?.[0])}%
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Actions</h3>
        <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
          {(["supply", "borrow", "repay", "withdraw", "supplyCollateral", "withdrawCollateral"] as const).map(a => (
            <button key={a} onClick={() => setAction(a)} style={{ padding: "6px 12px", background: action === a ? "#818cf8" : "#333", color: "#fff", border: "none", borderRadius: 4 }}>{a}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount" style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333" }} />
          <button onClick={fillMax} disabled={!pos} style={{ padding: "8px 12px", background: "#444", color: "#fff", border: "none", borderRadius: 6 }}>Max</button>
          <button onClick={doAction} disabled={isPending || !isConnected || !amount} style={{ padding: "8px 16px", background: "#4ade80", color: "#000", border: "none", borderRadius: 6 }}>Execute</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Simulate Action (preview)</h3>
        <p style={{ fontSize: 12, color: "#aaa" }}>
          Rough estimate of health factor after the selected action (ignores interest accrual during the tx).
          Useful for testing borrow/withdraw limits on Sepolia before confirming.
        </p>
        <div style={{ marginTop: 8, fontSize: 13 }}>
          {amount && pos && rsk ? (
            <SimulatePreview action={action} amount={amount} pos={pos} rsk={rsk} details={det} />
          ) : (
            <span style={{ color: "#666" }}>Enter an amount to preview HF impact</span>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Liquidate Unhealthy Position</h3>
        <p style={{ fontSize: 12, color: "#aaa" }}>Enter borrower address and repay amount (respects close factor: 50% or 100% below 0.95 HF). Test by making a position unhealthy via price drop or high borrow.</p>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input type="text" value={liquidateBorrower} onChange={e => setLiquidateBorrower(e.target.value)} placeholder="Borrower address" style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333" }} />
          <input type="number" value={liquidateAmount} onChange={e => setLiquidateAmount(e.target.value)} placeholder="Repay amount" style={{ width: 140, padding: 8, background: "#111", color: "#fff", border: "1px solid #333" }} />
          <button onClick={doLiquidate} disabled={isPending || !isConnected} style={{ padding: "8px 16px", background: "#f87171", color: "#fff", border: "none", borderRadius: 6 }}>Liquidate</button>
        </div>
      </div>

      <HistoricalChart />

      <div className="card" style={{ marginTop: 16, maxWidth: 480 }}>
        <h3>Flash Loan (9 bps premium)</h3>
        <p style={{ fontSize: 12, color: "#aaa", marginTop: 4 }}>
          Requires a receiver that implements onFlashLoan and repays amount + premium. Premium accrues to protocol reserves.
          <br />
          For Sepolia testing: deploy FlashLoanReceiver via <code>contracts/script/DeployFlashReceiver.s.sol</code> then paste its address here.
          See <a href="https://github.com/Onchain-Matrix/matrix-platform/blob/main/docs/FLASH-LOAN-TESTING.md" target="_blank" rel="noopener" style={{ color: "#818cf8" }}>docs/FLASH-LOAN-TESTING.md</a> for full steps.
        </p>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <input type="text" value={flashReceiver} onChange={(e) => setFlashReceiver(e.target.value)} placeholder="Receiver address (deploy test one)" style={{ flex: 1, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <input type="number" value={flashAmount} onChange={(e) => setFlashAmount(e.target.value)} placeholder="Amount" style={{ width: 120, padding: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <button onClick={doFlashLoan} disabled={isPending || !isConnected} style={{ padding: "8px 16px", background: "#818cf8", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>Flash</button>
        </div>
      </div>

      {isOwner && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Owner Controls</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <label><input type="checkbox" checked={pauseTarget} onChange={e => setPauseTarget(e.target.checked)} /> Pause</label>
            <button onClick={() => doOwnerAction("setPaused", [pauseTarget])} disabled={isPending}>Set Pause</button>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input type="number" value={eModeInput} onChange={e => setEModeInput(e.target.value)} placeholder="E-mode LLTV %" style={{ width: 100, padding: 6 }} />
            <button onClick={() => doOwnerAction("setEMode", [parseUnits(eModeInput, 16)])} disabled={isPending}>Set E-mode</button>
            <input type="number" value={rfInput} onChange={e => setRfInput(e.target.value)} placeholder="RF %" style={{ width: 80, padding: 6 }} />
            <button onClick={() => doOwnerAction("setReserveFactor", [parseUnits(rfInput, 16)])} disabled={isPending}>Set RF</button>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input type="number" value={incentiveInput} onChange={e => setIncentiveInput(e.target.value)} placeholder="Incentive %" style={{ width: 100, padding: 6 }} />
            <button onClick={() => doOwnerAction("setLiquidationIncentive", [parseUnits((100 + Number(incentiveInput)).toString(), 16)])} disabled={isPending}>Set Incentive</button>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="number" value={supplyCapInput} onChange={e => setSupplyCapInput(e.target.value)} placeholder="Supply Cap" style={{ width: 120, padding: 6 }} />
            <input type="number" value={borrowCapInput} onChange={e => setBorrowCapInput(e.target.value)} placeholder="Borrow Cap" style={{ width: 120, padding: 6 }} />
            <button onClick={() => doOwnerAction("setCaps", [parseUnits(supplyCapInput || "0", 18), parseUnits(borrowCapInput || "0", 18)])} disabled={isPending}>Set Caps</button>
            <input type="number" value={debtCeilingInput} onChange={e => setDebtCeilingInput(e.target.value)} placeholder="Debt Ceiling" style={{ width: 120, padding: 6 }} />
            <button onClick={() => doOwnerAction("setDebtCeiling", [parseUnits(debtCeilingInput || "0", 18)])} disabled={isPending}>Set Ceiling</button>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <input type="number" value={reservesWithdrawAmount} onChange={e => setReservesWithdrawAmount(e.target.value)} placeholder="Reserves amount" style={{ width: 140, padding: 6 }} />
            <button onClick={() => doOwnerAction("withdrawReserves", [address, parseUnits(reservesWithdrawAmount || "0", 18)])} disabled={isPending}>Withdraw Reserves</button>
          </div>
        </div>
      )}

      {availableMarkets.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h3>All Markets Overview</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {availableMarkets.map(m => <MarketOverview key={m.address} market={m} />)}
          </div>
        </div>
      )}
    </div>
  );
}

function SimulatePreview({ action, amount, pos, rsk, details }: { action: string; amount: string; pos: any; rsk: any; details: any }) {
  const amt = Number(amount) || 0;
  if (amt <= 0 || !pos) return null;

  const supplied = Number(formatUnits(pos[0], 18));
  const borrowed = Number(formatUnits(pos[1], 18));
  const collateral = Number(formatUnits(pos[2], 18));
  const currentHF = pos[3] === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff") ? Infinity : Number(formatUnits(pos[3], 18));
  const lltv = details ? Number(details[5]) / 1e18 : 0.8;
  // Rough price from risk or assume 1 for preview; better if we had price
  const price = rsk && rsk[2] && borrowed > 0 && collateral > 0
    ? Number(formatUnits(rsk[2], 18)) * (lltv) // approximate current price from liq price
    : 1;

  let newDebt = borrowed;
  let newColl = collateral;

  if (action === "borrow") newDebt += amt;
  else if (action === "repay") newDebt = Math.max(0, borrowed - amt);
  else if (action === "supplyCollateral") newColl += amt;
  else if (action === "withdrawCollateral") newColl = Math.max(0, collateral - amt);
  // supply/withdraw of loan token don't directly change HF in this simple model

  let newHF = Infinity;
  if (newDebt > 0 && newColl > 0) {
    const collValue = newColl * price;
    const maxDebt = collValue * lltv;
    newHF = maxDebt / newDebt;
  } else if (newDebt === 0) {
    newHF = Infinity;
  } else {
    newHF = 0;
  }

  const delta = currentHF === Infinity ? "—" : (newHF - currentHF).toFixed(3);
  const color = newHF < 1.05 ? "#f87171" : newHF < 1.2 ? "#fbbf24" : "#4ade80";

  return (
    <div>
      Current HF: {currentHF === Infinity ? "∞" : currentHF.toFixed(3)} → Preview HF:{" "}
      <span style={{ color }}>{newHF === Infinity ? "∞" : newHF.toFixed(3)}</span>
      {delta !== "—" && <span> (Δ {delta})</span>}
      <div style={{ fontSize: 11, color: "#888", marginTop: 4 }}>
        Note: preview uses approximate price from current position; on-chain healthFactor is authoritative after the tx.
      </div>
    </div>
  );
}
