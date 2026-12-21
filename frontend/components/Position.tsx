"use client";

import { useAccount, useReadContract, useChainId } from "wagmi";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES } from "../config/contracts";
import { formatUnits } from "viem";

export default function Position() {
  const { address } = useAccount();
  const chainId = useChainId();
  const market = MARKET_ADDRESSES[chainId] || "0x0000000000000000000000000000000000000000";

  const { data: supply } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "userSupplyAssets",
    args: address ? [address] : undefined,
  });
  const { data: borrow } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "userBorrowAssets",
    args: address ? [address] : undefined,
  });
  const { data: collat } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "collateralBalance",
    args: address ? [address] : undefined,
  });

  const fmt = (v: bigint | undefined) =>
    v ? Number(formatUnits(v, 18)).toLocaleString(undefined, { maximumFractionDigits: 4 }) : "0";

  return (
    <div className="card">
      <h3>Your Position</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#8b9bb4" }}>Supplied</span>
          <span style={{ fontWeight: 600 }}>{fmt(supply)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#8b9bb4" }}>Borrowed</span>
          <span style={{ fontWeight: 600 }}>{fmt(borrow)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#8b9bb4" }}>Collateral</span>
          <span style={{ fontWeight: 600 }}>{fmt(collat)}</span>
        </div>
      </div>
    </div>
  );
}
