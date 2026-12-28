"use client";

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { MATRIX_MARKET_ABI } from "../config/contracts";
import { getCollateralByChain } from "../config/assets";
import { getMarketsForChain, MarketInfo } from "../config/markets";
import { useChainPreference } from "../context/ChainPreference";

const ERC20_ABI = [
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{name:"spender",type:"address"},{name:"amount",type:"uint256"}], outputs: [{type:"bool"}] },
] as const;

const STABLES: Record<number, { USDC: `0x${string}`; USDT: `0x${string}` }> = {
  1: { USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7" },
  56: { USDC: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", USDT: "0x55d398326f99059fF775485246999027B3197955" },
  8453: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", USDT: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2" },
  11155111: { USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7" },
  97: { USDC: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", USDT: "0x55d398326f99059fF775485246999027B3197955" },
};

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  const [supplyAmount, setSupplyAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [collateralAmount, setCollateralAmount] = useState("");
  const [borrowAmount, setBorrowAmount] = useState("");
  const [repayAmount, setRepayAmount] = useState("");
  const [supplyToken, setSupplyToken] = useState<"USDC" | "USDT">("USDC");
  const [borrowToken, setBorrowToken] = useState<"USDC" | "USDT">("USDC");
  const [selectedCollateral, setSelectedCollateral] = useState("");
  const [selectedMarketIndex, setSelectedMarketIndex] = useState(0);
  const { address, chain, isConnected: wagmiConnected } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const chainId = wagmiConnected ? connectedChainId : preferredChainId;
  const { writeContract, isPending } = useWriteContract();

  const availableMarkets = getMarketsForChain(chainId);
  const selectedMarket: MarketInfo | undefined = availableMarkets[selectedMarketIndex] || availableMarkets[0];
  const market = selectedMarket?.address || "0x0000000000000000000000000000000000000000";

  useEffect(() => {
    setSelectedMarketIndex(0);
  }, [chainId]);

  const stables = STABLES[chainId] || STABLES[1];
  const supplyTokenAddr = stables[supplyToken];
  const repayTokenAddr = stables[borrowToken];

  const rwaCollaterals = getCollateralByChain(chainId).filter(a => a.category === "RWA Stock" || a.category === "RWA Commodity" || a.category === "RWA Metal");
  const selectedCol = rwaCollaterals.find(c => c.symbol === selectedCollateral);

  const enabled = market !== "0x0000000000000000000000000000000000000000";

  const { data: userSupply } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "userSupplyAssets",
    args: address ? [address] : undefined,
    query: { enabled: !!address && enabled },
  });
  const { data: userBorrow } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "userBorrowAssets",
    args: address ? [address] : undefined,
    query: { enabled: !!address && enabled },
  });
  const { data: userCollateral } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "collateralBalance",
    args: address ? [address] : undefined,
    query: { enabled: !!address && enabled },
  });
  const { data: health } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "healthFactor",
    args: address ? [address] : undefined,
    query: { enabled: !!address && enabled },
  });
  const { data: utilization } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getUtilization",
    query: { enabled },
  });
  const { data: totalSupply } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "totalSupplyAssets",
    query: { enabled },
  });
  const { data: totalBorrow } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "totalBorrowAssets",
    query: { enabled },
  });
  const { data: rates } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getRates",
    query: { enabled },
  });
  const { data: maxBorrowCapacity } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "maxBorrow",
    args: address ? [address] : undefined,
    query: { enabled: !!address && enabled },
  });
  const { data: reserveFactor } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "reserveFactor",
    query: { enabled },
  });
  const { data: oraclePrice } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getPrice",
    query: { enabled },
  });
  const { data: supplyCap } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "supplyCap",
    query: { enabled },
  });
  const { data: borrowCap } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "borrowCap",
    query: { enabled },
  });

  const format = (v: bigint | undefined) => v ? Number(formatUnits(v, 18)).toFixed(2) : "0.00";
  const utilPct = utilization ? Number(formatUnits(utilization as bigint, 16)).toFixed(1) : "0.0";
  const SECONDS_PER_YEAR = 365.25 * 24 * 3600;
  const borrowApy = rates && rates[0] ? (Number(rates[0]) * SECONDS_PER_YEAR / 1e18 * 100).toFixed(2) : "—";
  const supplyApy = rates && rates[1] ? (Number(rates[1]) * SECONDS_PER_YEAR / 1e18 * 100).toFixed(2) : "—";
  const rfPct = reserveFactor ? (Number(formatUnits(reserveFactor as bigint, 18)) * 100).toFixed(1) : "—";
  const priceDisplay = oraclePrice ? Number(formatUnits(oraclePrice as bigint, 18)).toFixed(4) : "—";

  const approveSupply = () => {
    if (!address || !chain || !supplyAmount || !enabled) return;
    writeContract({
      address: supplyTokenAddr,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [market, parseUnits(supplyAmount, 18)],
      account: address,
      chain,
    });
  };

  const doSupply = () => {
    if (!address || !chain || !supplyAmount || !enabled) return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "supply",
      args: [parseUnits(supplyAmount, 18)],
      account: address,
      chain,
    });
  };

  const doWithdraw = () => {
    if (!address || !chain || !withdrawAmount || !enabled) return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "withdraw",
      args: [parseUnits(withdrawAmount, 18)],
      account: address,
      chain,
    });
  };

  const approveCollateral = () => {
    if (!address || !chain || !selectedCol || !collateralAmount || !enabled) return;
    writeContract({
      address: selectedCol.address,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [market, parseUnits(collateralAmount, selectedCol.decimals)],
      account: address,
      chain,
    });
  };

  const depositCollateral = () => {
    if (!address || !chain || !collateralAmount || !enabled) return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "supplyCollateral",
      args: [parseUnits(collateralAmount, 18)],
      account: address,
      chain,
    });
  };

  const doBorrow = () => {
    if (!address || !chain || !borrowAmount || !enabled) return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "borrow",
      args: [parseUnits(borrowAmount, 18)],
      account: address,
      chain,
    });
  };

  const approveRepay = () => {
    if (!address || !chain || !repayAmount || !enabled) return;
    writeContract({
      address: repayTokenAddr,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [market, parseUnits(repayAmount, 18)],
      account: address,
      chain,
    });
  };

  const doRepay = () => {
    if (!address || !chain || !repayAmount || !enabled) return;
    writeContract({
      address: market,
      abi: MATRIX_MARKET_ABI,
      functionName: "repay",
      args: [parseUnits(repayAmount, 18)],
      account: address,
      chain,
    });
  };

  const copyAddress = (addr: string) => {
    navigator.clipboard.writeText(addr);
    alert("Address copied");
  };

  const explorerBase = chainId === 56 ? "https://bscscan.com" : chainId === 8453 ? "https://basescan.org" : chainId === 11155111 ? "https://sepolia.etherscan.io" : "https://etherscan.io";

  return (
    <div>
      <div className="section-header">
        <h2>Lend & Borrow · Isolated Markets</h2>
        <p>Supply stablecoins to earn. Deposit RWA collateral then borrow USDC or USDT. Positions, utilization, and rates are read live from the selected market.</p>
      </div>

      {availableMarkets.length > 0 && (
        <div style={{ marginTop: 12, marginBottom: 16 }}>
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
          {selectedMarket && (
            <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>
              {selectedMarket.address.slice(0, 10)}...{selectedMarket.address.slice(-8)} · Loan: {selectedMarket.loanSymbol} · Collateral: {selectedMarket.collateralSymbol}
            </div>
          )}
        </div>
      )}

      {enabled && (
        <div className="card" style={{ marginTop: 16, marginBottom: 16 }}>
          <h3>Market Overview</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginTop: 12 }}>
            <div><div style={{ fontSize: 12, color: "#888" }}>Total Supplied</div><div style={{ fontSize: 16 }}>{format(totalSupply as bigint)}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Total Borrowed</div><div style={{ fontSize: 16 }}>{format(totalBorrow as bigint)}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Utilization</div><div style={{ fontSize: 16 }}>{utilPct}%</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Oracle Price</div><div style={{ fontSize: 16 }}>{priceDisplay}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Borrow APY</div><div style={{ fontSize: 16, color: "#f87171" }}>{borrowApy}%</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Supply APY</div><div style={{ fontSize: 16, color: "#4ade80" }}>{supplyApy}%</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Reserve Factor</div><div style={{ fontSize: 16 }}>{rfPct}%</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Supply Cap</div><div style={{ fontSize: 16 }}>{supplyCap && (supplyCap as bigint) > 0n ? format(supplyCap as bigint) : "Unlimited"}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Borrow Cap</div><div style={{ fontSize: 16 }}>{borrowCap && (borrowCap as bigint) > 0n ? format(borrowCap as bigint) : "Unlimited"}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Avail. Supply</div><div style={{ fontSize: 16 }}>{supplyCap && (supplyCap as bigint) > 0n && totalSupply ? format(((supplyCap as bigint) - (totalSupply as bigint)) > 0n ? (supplyCap as bigint) - (totalSupply as bigint) : 0n) : "—"}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Avail. Borrow</div><div style={{ fontSize: 16 }}>{borrowCap && (borrowCap as bigint) > 0n && totalBorrow ? format(((borrowCap as bigint) - (totalBorrow as bigint)) > 0n ? (borrowCap as bigint) - (totalBorrow as bigint) : 0n) : "—"}</div></div>
          </div>
        </div>
      )}

      {isConnected && enabled && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3>Your Position</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginTop: 12 }}>
            <div><div style={{ fontSize: 12, color: "#888" }}>Supplied</div><div style={{ fontSize: 16 }}>{format(userSupply as bigint)}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Borrowed</div><div style={{ fontSize: 16 }}>{format(userBorrow as bigint)}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Collateral</div><div style={{ fontSize: 16 }}>{format(userCollateral as bigint)}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Health Factor</div><div style={{ fontSize: 16, color: health && (health as bigint) < 1e18 ? "#f87171" : "#4ade80" }}>{health ? Number(formatUnits(health as bigint, 18)).toFixed(2) : "—"}</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Max Borrow</div><div style={{ fontSize: 16 }}>{format(maxBorrowCapacity as bigint)}</div></div>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div className="card">
          <h3>Supply to Earn</h3>
          <p style={{ fontSize: 13, color: "#aaa", margin: "8px 0 12px" }}>Choose the stablecoin you want to lend. Rate rises with utilization.</p>
          <label style={{ fontSize: 13 }}>Asset</label>
          <select value={supplyToken} onChange={(e) => setSupplyToken(e.target.value as "USDC" | "USDT")} style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
            <option value="USDC">USDC</option>
            <option value="USDT">USDT</option>
          </select>
          <label style={{ fontSize: 13 }}>Supply Amount</label>
          <input type="number" value={supplyAmount} onChange={(e) => setSupplyAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button onClick={approveSupply} disabled={!isConnected || !supplyAmount || isPending || !enabled} style={{ flex: 1, padding: 10, background: "#333", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>1. Approve</button>
            <button onClick={doSupply} disabled={!isConnected || !supplyAmount || isPending || !enabled} style={{ flex: 1, padding: 10, background: "#4ade80", color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>2. Supply</button>
          </div>

          <label style={{ fontSize: 13, marginTop: 16, display: "block" }}>Withdraw Amount</label>
          <input type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <button onClick={doWithdraw} disabled={!isConnected || !withdrawAmount || isPending || !enabled} style={{ width: "100%", marginTop: 8, padding: 10, background: "#555", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>Withdraw</button>
        </div>

        <div className="card">
          <h3>Borrow Against RWA</h3>
          <p style={{ fontSize: 13, color: "#aaa", margin: "8px 0 12px" }}>Choose collateral, deposit it, then borrow USDC or USDT.</p>
          <label style={{ fontSize: 13 }}>Collateral Token</label>
          <select value={selectedCollateral} onChange={(e) => setSelectedCollateral(e.target.value)} style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
            <option value="">Select RWA collateral</option>
            {rwaCollaterals.map(c => (
              <option key={c.symbol + c.address} value={c.symbol}>{c.symbol} — {c.name}</option>
            ))}
          </select>
          <label style={{ fontSize: 13 }}>Collateral Amount</label>
          <input type="number" value={collateralAmount} onChange={(e) => setCollateralAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <label style={{ fontSize: 13 }}>Borrow Asset</label>
          <select value={borrowToken} onChange={(e) => setBorrowToken(e.target.value as "USDC" | "USDT")} style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 8, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
            <option value="USDC">USDC</option>
            <option value="USDT">USDT</option>
          </select>
          <label style={{ fontSize: 13 }}>Borrow Amount</label>
          <input type="number" value={borrowAmount} onChange={(e) => setBorrowAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button onClick={approveCollateral} disabled={!isConnected || !selectedCollateral || !collateralAmount || isPending || !enabled} style={{ flex: 1, padding: 8, background: "#333", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12 }}>1. Approve</button>
            <button onClick={depositCollateral} disabled={!isConnected || !collateralAmount || isPending || !enabled} style={{ flex: 1, padding: 8, background: "#555", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12 }}>2. Deposit</button>
            <button onClick={doBorrow} disabled={!isConnected || !borrowAmount || isPending || !enabled} style={{ flex: 1, padding: 8, background: "#6366f1", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>3. Borrow</button>
          </div>

          <label style={{ fontSize: 13, marginTop: 16, display: "block" }}>Repay Amount</label>
          <input type="number" value={repayAmount} onChange={(e) => setRepayAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={approveRepay} disabled={!isConnected || !repayAmount || isPending || !enabled} style={{ flex: 1, padding: 8, background: "#333", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12 }}>Approve</button>
            <button onClick={doRepay} disabled={!isConnected || !repayAmount || isPending || !enabled} style={{ flex: 1, padding: 8, background: "#f87171", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Repay</button>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 32 }}>
        <h3>Accepted RWA Collateral</h3>
        <div className="table" style={{ marginTop: 12 }}>
          <div className="table-header">
            <span>Symbol</span><span>Name</span><span>Category</span><span>Max LTV</span><span>Token</span>
          </div>
          {rwaCollaterals.map(c => (
            <div className="table-row" key={c.symbol + c.address}>
              <span>{c.symbol}</span>
              <span>{c.name}</span>
              <span>{c.category}</span>
              <span>{(c.recommendedLltv / 100).toFixed(0)}%</span>
              <span>
                <a href={`${explorerBase}/token/${c.address}`} target="_blank" rel="noreferrer" style={{ color: "#6366f1", fontSize: 12 }}>View</a>
                {" · "}
                <button onClick={() => copyAddress(c.address)} style={{ background: "none", border: "none", color: "#aaa", cursor: "pointer", fontSize: 12 }}>Copy</button>
              </span>
            </div>
          ))}
        </div>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Interest accrues on-chain using a two-slope model with configurable reserve factor. Higher utilization raises both borrow and supply rates. Health factor is checked on borrow and collateral withdrawal. DualOracle provides price redundancy. Max utilization is capped at 95%. Liquidation close factor is 50% normally, or 100% when health factor is below 0.95. Supply and borrow caps are owner-configurable (0 = unlimited).
      </p>
    </div>
  );
}
