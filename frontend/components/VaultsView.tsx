"use client";

import { useState } from "react";
import VaultModal from "./VaultModal";

const VAULTS = [
  { name: "Matrix USDC", asset: "USDC", address: "0x0000000000000000000000000000000000000001" as `0x${string}` },
  { name: "Matrix USDT", asset: "USDT", address: "0x0000000000000000000000000000000000000002" as `0x${string}` },
];

export default function VaultsView({ isConnected }: { isConnected: boolean }) {
  const [selected, setSelected] = useState<{ vault: typeof VAULTS[0]; mode: "deposit" | "redeem" } | null>(null);

  return (
    <div>
      <div className="section-header">
        <h2>Earn · Managed Vaults</h2>
        <p>Deposit an approved stablecoin and receive ERC-4626 vault shares. The vault allocates across approved lending and RWA strategies.</p>
      </div>

      <div className="table">
        <div className="table-header">
          <span>Vault</span>
          <span>Asset</span>
          <span>Deposits</span>
          <span>NAV</span>
          <span></span>
        </div>
        {VAULTS.map((v) => (
          <div className="table-row" key={v.name}>
            <div>
              <div className="vault-name">{v.name}</div>
              <div className="vault-sub">Stablecoin + RWA vault</div>
            </div>
            <span>{v.asset}</span>
            <span>—</span>
            <div>
              <div className="nav-val">{v.asset === "USDC" ? "$1.0872" : "$1.0635"}</div>
              <div className="nav-change">{v.asset === "USDC" ? "+2.41%" : "+1.98%"}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn-sm" onClick={() => setSelected({ vault: v, mode: "deposit" })} disabled={!isConnected}>Deposit</button>
              <button className="btn-sm" onClick={() => setSelected({ vault: v, mode: "redeem" })} disabled={!isConnected}>Redeem</button>
            </div>
          </div>
        ))}
      </div>

      {!isConnected && (
        <p className="empty-note">Connect your wallet to deposit or redeem.</p>
      )}

      <p className="disclaimer">
        Vault shares give a redemption claim and eligibility for Stablecoin Airdrops from realized surplus after losses, costs, and reserves. Payouts are not guaranteed. Redemptions settle at net asset value.
      </p>

      {selected && (
        <VaultModal vault={selected.vault} mode={selected.mode} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
