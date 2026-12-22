"use client";

import { useState } from "react";
import { ConnectKitButton } from "connectkit";
import { useAccount, useChainId } from "wagmi";
import MarketsView from "../components/MarketsView";
import VaultsView from "../components/VaultsView";
import P2PView from "../components/P2PView";

type Section = "earn" | "borrow" | "p2p";

const CHAINS: Record<number, string> = {
  1: "Ethereum",
  56: "BNB Chain",
  8453: "Base",
  4663: "Robinhood",
};

export default function Home() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const chainName = CHAINS[chainId] || `Chain ${chainId}`;
  const [section, setSection] = useState<Section>("earn");

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <div className="logo">M</div>
          <div>
            <h1>Onchain Matrix</h1>
            <p>{isConnected ? chainName : "Connect wallet"}</p>
          </div>
        </div>

        <nav className="nav">
          <button className={section === "earn" ? "nav-btn active" : "nav-btn"} onClick={() => setSection("earn")}>
            Earn
          </button>
          <button className={section === "borrow" ? "nav-btn active" : "nav-btn"} onClick={() => setSection("borrow")}>
            Lend & Borrow
          </button>
          <button className={section === "p2p" ? "nav-btn active" : "nav-btn"} onClick={() => setSection("p2p")}>
            P2P
          </button>
        </nav>

        <ConnectKitButton />
      </header>

      {section === "earn" && <VaultsView isConnected={isConnected} />}
      {section === "borrow" && <MarketsView isConnected={isConnected} />}
      {section === "p2p" && <P2PView isConnected={isConnected} />}
    </div>
  );
}
