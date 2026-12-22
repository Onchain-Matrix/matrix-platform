"use client";

import { useState } from "react";
import { useChainId } from "wagmi";
import VaultModal from "./VaultModal";
import { ADDRESS_BOOK } from "../config/addresses";

export default function VaultsView({ isConnected }: { isConnected: boolean }) {
  const chainId = useChainId();
  const addrs = ADDRESS_BOOK[chainId];
  const [selected, setSelected] = useState<{ name: string; asset: string; address: `0x${string}`; mode: "deposit" | "redeem" } | null>(null);

  const vaults = addrs
    ? [
        { name: "Matrix USDC", asset: "USDC", address: addrs.loanToken, apy: "4.8%" },
        { name: "Matrix USDT", asset: "USDT", address: addrs.loanToken, apy: "4.6%" },
      ]
    : [];

  return (
    <div>
      <div className="section-header">
        <h2>Earn · Managed Vaults</h2>
        <p>Deposit an approved stablecoin and receive ERC-4626 vault shares. The vault allocates across approved lending and RWA strategies. Shares are minted only by the vault contract — they cannot be faked.</p>
      </div>

      {vaults.length === 0 ? (
        <p className="empty-note">Switch to Ethereum, Sepolia, BNB Chain, or Base to see vaults.</p>
      ) : (
        <div className="table">
          <div className="table-header">
            <span>Vault</span>
            <span>Asset</span>
            <span>Est. APY</span>
            <span>Deposits</span>
            <span>NAV</span>
            <span></span>
          </div>
          {vaults.map((v) => (
            <div className="table-row" key={v.name}>
              <div>
                <div className="vault-name">{v.name}</div>
                <div className="vault-sub">{addrs?.name} · Stablecoin + RWA</div>
              </div>
              <span>{v.asset}</span>
              <span style={{ color: "#4ade80" }}>{v.apy}</span>
              <span>—</span>
              <div>
                <div className="nav-val">—</div>
                <div className="nav-change">—</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn-sm" onClick={() => setSelected({ ...v, mode: "deposit" })} disabled={!isConnected}>Deposit</button>
                <button className="btn-sm" onClick={() => setSelected({ ...v, mode: "redeem" })} disabled={!isConnected}>Redeem</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!isConnected && vaults.length > 0 && (
        <p className="empty-note">Connect your wallet to deposit or redeem.</p>
      )}

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Vault shares give a redemption claim and eligibility for Stablecoin Airdrops from realized surplus after losses, costs, and reserves. Payouts are not guaranteed. Redemptions settle at net value.
      </p>

      {selected && (
        <VaultModal
          vault={selected}
          mode={selected.mode}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
