"use client";

import { useState } from "react";
import { ConnectKitButton } from "connectkit";
import { useAccount } from "wagmi";
import MarketsView from "../components/MarketsView";
import VaultsView from "../components/VaultsView";
import P2PView from "../components/P2PView";

type Section = "home" | "earn" | "borrow" | "p2p";

export default function Home() {
  const { isConnected } = useAccount();
  const [section, setSection] = useState<Section>("home");

  if (section !== "home") {
    return (
      <div className="app">
        <header className="nav">
          <div className="brand" onClick={() => setSection("home")} style={{ cursor: "pointer" }}>
            <img src="/logo.png" alt="Onchain Matrix" style={{ height: 36 }} />
          </div>
          <nav className="nav-links">
            <button className={section === "earn" ? "active" : ""} onClick={() => setSection("earn")}>Earn</button>
            <button className={section === "borrow" ? "active" : ""} onClick={() => setSection("borrow")}>Lend & Borrow</button>
            <button className={section === "p2p" ? "active" : ""} onClick={() => setSection("p2p")}>P2P</button>
          </nav>
          <ConnectKitButton />
        </header>
        <div style={{ padding: "24px 0" }}>
          {section === "earn" && <VaultsView isConnected={isConnected} />}
          {section === "borrow" && <MarketsView isConnected={isConnected} />}
          {section === "p2p" && <P2PView isConnected={isConnected} />}
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="nav">
        <div className="brand">
          <img src="/logo.png" alt="Onchain Matrix" style={{ height: 40 }} />
        </div>
        <nav className="nav-links">
          <button onClick={() => setSection("earn")}>Earn</button>
          <button onClick={() => setSection("borrow")}>Lend & Borrow</button>
          <button onClick={() => setSection("p2p")}>P2P</button>
        </nav>
        <ConnectKitButton />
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

      <div className="table-wrap">
        <div className="table">
          <div className="table-header">
            <span>Vault</span>
            <span>Asset</span>
            <span>Deposits</span>
            <span>NAV</span>
            <span></span>
          </div>
          <div className="table-row" onClick={() => setSection("earn")}>
            <div>
              <div className="vault-name">Matrix USDC</div>
              <div className="vault-sub">Stablecoin yield vault</div>
            </div>
            <span>USDC</span>
            <span>—</span>
            <div>
              <div className="nav-val">$1.0872</div>
              <div className="nav-change">+2.41%</div>
            </div>
            <span className="chevron">›</span>
          </div>
          <div className="table-row" onClick={() => setSection("earn")}>
            <div>
              <div className="vault-name">Matrix USDT</div>
              <div className="vault-sub">Stablecoin yield vault</div>
            </div>
            <span>USDT</span>
            <span>—</span>
            <div>
              <div className="nav-val">$1.0635</div>
              <div className="nav-change">+1.98%</div>
            </div>
            <span className="chevron">›</span>
          </div>
        </div>
      </div>

      <footer className="footer">
        <div className="footer-links">
          <a href="https://onchainmatrix.com">Website</a>
          <a href="https://onchainmatrix.com/#protocol">Protocol</a>
          <a href="https://onchainmatrix.gitbook.io/onchain-matrix">Documentation</a>
          <a href="https://github.com/Onchain-Matrix/matrix-platform">GitHub</a>
        </div>
        <p className="footer-disclaimer">
          This website is an overview for discussion and is not an offer to sell or a solicitation to buy any token or security.
          Digital assets, smart contracts, credit and tokenized real-world assets carry material risk, including loss of capital.
        </p>
        <p style={{ marginTop: 14 }}>© 2026 Onchain Matrix. All rights reserved.</p>
      </footer>
    </div>
  );
}
