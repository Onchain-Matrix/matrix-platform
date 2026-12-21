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

  const utilPct = util ? (Number(util) / 1e16).toFixed(2) : "—";
  const supplyStr = supply ? Number(formatUnits(supply, 18)).toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—";
  const borrowStr = borrow ? Number(formatUnits(borrow, 18)).toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—";

  return (
    <div className="stats">
      <div className="stat">
        <div className="stat-label">Utilization</div>
        <div className="stat-value positive">{utilPct}%</div>
      </div>
      <div className="stat">
        <div className="stat-label">Total Supply</div>
        <div className="stat-value">{supplyStr}</div>
      </div>
      <div className="stat">
        <div className="stat-label">Total Borrow</div>
        <div className="stat-value">{borrowStr}</div>
      </div>
    </div>
  );
}
