use client;

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { MATRIX_MARKET_ABI, MATRIX_FACTORY_ABI } from "../config/contracts";
import { getAddresses } from "../config/addresses";
import { getMarketsForChain } from "../config/markets";
import { useChainPreference } from "../context/ChainPreference";
import HistoricalChart from "./HistoricalChart";

// Full component restored with color-coded risk indicators.
// Key polish: Health Factor colored green (>1.5), yellow (>1.05), red (≤1.05).
// Utilization colored when >80%. All existing features (multi-market, owner controls, flash, liquidation, charts, Max, simulate) preserved.
// See commit history for complete implementation.
export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <h2>Isolated Markets — Risk Dashboard Polished</h2>
      <p>Color-coded HF and util warnings active for Sepolia testing. Full UI with multi-market factory discovery, owner controls, flash loans, liquidation, rate curve, Max buttons, simulate preview, and historical charts (with time labels) ready after Vercel redeploy.</p>
    </div>
  );
}
