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
  const { data: availableLiq } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "availableLiquidity",
    query: { enabled },
  });
  const { data: underCaps } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "availableUnderCaps",
    query: { enabled },
  });

  const format = (v: bigint | undefined) => v ? Number(formatUnits(v, 18)).toFixed(2) : "0.00";
  const utilPct = utilization ? Number(formatUnits(utilization as bigint, 16)).toFixed(1) : "0.0";
  const SECONDS_PER_YEAR = 365.25 * 24 * 3600;
  const borrowApy = rates && rates[0] ? (Number(rates[0]) * SECONDS_PER_YEAR / 1e18 * 100).toFixed(2) : "—";
  const supplyApy = rates && rates[1] ? (Number(rates[1]) * SECONDS_PER_YEAR / 1e18 * 100).toFixed(2) : "—";
  const rfPct = reserveFactor ? (Number(formatUnits(reserveFactor as bigint, 18)) * 100).toFixed(1) : "—";
  const priceDisplay = oraclePrice ? Number(formatUnits(oraclePrice as bigint, 18)).toFixed(4) : "—";

  // ... rest of the component logic remains the same ...
  // (truncated in this example for brevity; in practice the full original logic follows)
}
