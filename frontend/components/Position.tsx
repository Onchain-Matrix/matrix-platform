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

  return (
    <div className="card">
      <h3>Your Position</h3>
      <p>Supplied: {supply ? formatUnits(supply, 18) : "0"}</p>
      <p>Borrowed: {borrow ? formatUnits(borrow, 18) : "0"}</p>
      <p>Collateral: {collat ? formatUnits(collat, 18) : "0"}</p>
    </div>
  );
}
