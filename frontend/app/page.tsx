"use client";

import { ConnectKitButton } from "connectkit";
import { useAccount, useChainId } from "wagmi";
import Markets from "../components/Markets";
import Position from "../components/Position";
import Actions from "../components/Actions";

const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum",
  56: "BNB Chain",
  8453: "Base",
  4663: "Robinhood Chain",
};

export default function Home() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const chainName = CHAIN_NAMES[chainId] || `Chain ${chainId}`;

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <div className="logo">M</div>
          <div>
            <h1>Onchain Matrix</h1>
            <p>Isolated Credit Markets · {chainName}</p>
          </div>
        </div>
        <div className="connect-wrap">
          <ConnectKitButton />
        </div>
      </header>

      {!isConnected ? (
        <div className="hero">
          <h2>Efficient Isolated Lending</h2>
          <p>
            Supply assets, borrow against collateral, and manage positions across isolated markets. Built for capital efficiency.
          </p>
          <ConnectKitButton />
          <p style={{ marginTop: 20, fontSize: "0.85rem" }}>
            Ethereum · BNB Chain · Base · Robinhood Chain
          </p>
        </div>
      ) : (
        <>
          <Markets />
          <div className="grid-2">
            <Position />
            <Actions />
          </div>
        </>
      )}
    </div>
  );
}
