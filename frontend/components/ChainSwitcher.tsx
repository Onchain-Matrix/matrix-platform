"use client";

import { useAccount, useSwitchChain, useChainId } from "wagmi";
import { supportedChains } from "../config/chains";

export default function ChainSwitcher() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  return (
    <select
      value={chainId}
      onChange={(e) => {
        const id = Number(e.target.value);
        if (isConnected) {
          switchChain({ chainId: id });
        }
      }}
      style={{
        background: "#1a1a2e",
        color: "#fff",
        border: "1px solid #333",
        borderRadius: 8,
        padding: "8px 12px",
        marginRight: 12,
        cursor: "pointer",
      }}
    >
      {supportedChains.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
