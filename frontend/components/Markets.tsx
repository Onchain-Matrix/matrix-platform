"use client";

import { useReadContract, useChainId } from "wagmi";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES } from "../config/contracts";
import { formatUnits } from "viem";

export default function Markets() {
  const chainId = useChainId();
  const market = MARKET_ADDRESSES[chainId] || "0x0000000000000000000000000000000000000000";

  const { data: util } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getUtilization",
  });
  const { data: supply } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "totalSupplyAssets",
  });
  const { data: borrow } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "totalBorrowAssets",
  });

  return (
    <div className="card">
      <h3>Market Overview</h3>
      <p>Utilization: {util ? (Number(util) / 1e16).toFixed(2) + "%" : "—"}</p>
      <p>Total Supply: {supply ? formatUnits(supply, 18) : "—"}</p>
      <p>Total Borrow: {borrow ? formatUnits(borrow, 18) : "—"}</p>
      <p style={{ fontSize: "0.85em", color: "#94a3b8" }}>Market: {market}</p>
    </div>
  );
}
