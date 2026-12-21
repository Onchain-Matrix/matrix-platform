"use client";

import { ConnectKitButton } from "connectkit";
import { useAccount, useChainId } from "wagmi";
import Markets from "../components/Markets";
import Position from "../components/Position";
import Actions from "../components/Actions";
import { SolanaWallet } from "../components/SolanaWallet";

export default function Home() {
  const { isConnected } = useAccount();
  const chainId = useChainId();

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1 style={{ margin: 0 }}>Onchain Matrix</h1>
          <p style={{ margin: "4px 0 0", color: "#94a3b8" }}>Hybrid Credit Platform · Chain {chainId}</p>
        </div>
        <ConnectKitButton />
        <SolanaWallet />
      </div>

      {!isConnected ? (
        <div className="card">
          <p>Connect your wallet to interact with isolated lending markets.</p>
          <p style={{ fontSize: "0.9em", color: "#94a3b8" }}>
            Supported: Ethereum, BNB Chain, Base, Robinhood Chain (4663), and Solana (via adapter).
          </p>
        </div>
      ) : (
        <>
          <Markets />
          <div className="grid">
            <Position />
            <Actions />
          </div>
        </>
      )}
    </div>
  );
}
