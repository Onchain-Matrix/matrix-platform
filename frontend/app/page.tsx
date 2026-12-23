"use client";

import { useState } from "react";
import { ConnectKitButton } from "connectkit";
import { useAccount, useDisconnect } from "wagmi";
import MarketsView from "../components/MarketsView";
import VaultsView from "../components/VaultsView";
import P2PView from "../components/P2PView";
import BasketView from "../components/BasketView";
import ChainSwitcher from "../components/ChainSwitcher";
import History from "../components/History";
import Faucet from "../components/Faucet";

const LOGO = "https://raw.githubusercontent.com/Onchain-Matrix/brand-assets/main/logo_horizontal.png";

type Section = "home" | "earn" | "borrow" | "p2p" | "basket";

function WalletButton() {
  const { disconnect } = useDisconnect();
  const { isConnected } = useAccount();

  return (
    <ConnectKitButton.Custom>
      {({ isConnected: ckConnected, show, address, ensName }) => {
        const short = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";
        if (ckConnected || isConnected) {
          return (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                onClick={show}
                style={{
                  padding: "8px 14px",
                  background: "#1a1a1a",
                  color: "#fff",
                  border: "1px solid #333",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontSize: 14,
                }}
              >
                {ensName || short}
              </button>
              <button
                onClick={() => disconnect()}
                style={{
                  padding: "8px 12px",
                  background: "transparent",
                  color: "#f87171",
                  border: "1px solid #f87171",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Disconnect
              </button>
            </div>
          );
        }
        return (
          <button
            onClick={show}
            style={{
              padding: "8px 16px",
              background: "#6366f1",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Connect Wallet
          </button>
        );
      }}
    </ConnectKitButton.Custom>
  );
}

export default function Home() {
  const { isConnected } = useAccount();
  const [section, setSection] = useState<Section>("home");

  if (section !== "home") {
    return (
      <div className="app">
        <header className="nav">
          <div className="brand" onClick={() => setSection("home")} style={{ cursor: "pointer" }}>
            <img src={LOGO} alt="Onchain Matrix" style={{ height: 40 }} />
          </div>
          <nav className="nav-links">
            <button className={section === "earn" ? "active" : ""} onClick={() => setSection("earn")}>Earn</button>
            <button className={section === "borrow" ? "active" : ""} onClick={() => setSection("borrow")}>Lend & Borrow</button>
            <button className={section === "p2p" ? "active" : ""} onClick={() => setSection("p2p")}>P2P</button>
            <button className={section === "basket" ? "active" : ""} onClick={() => setSection("basket")}>Basket</button>
          </nav>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <ChainSwitcher />
            <WalletButton />
          </div>
        </header>
        <div style={{ padding: "24px 0" }}>
          {section === "earn" && (
            <>
              <VaultsView isConnected={isConnected} />
              <Faucet />
              <div style={{ marginTop: 32 }}><History /></div>
            </>
          )}
          {section === "borrow" && (
            <>
              <MarketsView isConnected={isConnected} />
              <div style={{ marginTop: 32 }}><History /></div>
            </>
          )}
          {section === "p2p" && <P2PView isConnected={isConnected} />}
          {section === "basket" && <BasketView />}
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="nav">
        <div className="brand">
          <img src={LOGO} alt="Onchain Matrix" style={{ height: 48 }} />
        </div>
        <nav className="nav-links">
          <button onClick={() => setSection("earn")}>Earn</button>
          <button onClick={() => setSection("borrow")}>Lend & Borrow</button>
          <button onClick={() => setSection("p2p")}>P2P</button>
          <button onClick={() => setSection("basket")}>Basket</button>
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <ChainSwitcher />
          <WalletButton />
        </div>
      </header>

      <section className="hero">
        <h1>Earn More on<br /><span>Stablecoins and RWAs</span></h1>
        <p className="sub">Managed vaults that allocate across lending and real-world asset strategies in a transparent, permissionless credit ecosystem.</p>
        <button className="btn-launch" onClick={() => setSection("earn")}>Launch App</button>
      </section>

      <div className="section-title">
        <h2>Choose How You Allocate</h2>
        <p>Managed vaults, isolated markets, or direct P2P loans.</p>
      </div>

      <div className="products">
        <div className="product-card" onClick={() => setSection("earn")}>
          <div className="product-icon">🏦</div>
          <h3>Managed Vaults</h3>
          <p>Curated strategies managed onchain for diversified yield across lending and RWA.</p>
        </div>
        <div className="product-card" onClick={() => setSection("borrow")}>
          <div className="product-icon">📦</div>
          <h3>Isolated Markets</h3>
          <p>Isolated lending markets with risk containment and clear parameters.</p>
        </div>
        <div className="product-card" onClick={() => setSection("p2p")}>
          <div className="product-icon">🤝</div>
          <h3>P2P Loans</h3>
          <p>Direct P2P loans with full control, transparency, and no intermediaries.</p>
        </div>
      </div>
    </div>
  );
}
