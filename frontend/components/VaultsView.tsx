"use client";

import { useState } from "react";
import { useAccount, useChainId } from "wagmi";
import VaultModal from "./VaultModal";
import { VAULTS } from "../config/assets";
import { ADDRESS_BOOK } from "../config/addresses";
import { useChainPreference } from "../context/ChainPreference";

export default function VaultsView({ isConnected }: { isConnected: boolean }) {
  const { isConnected: wagmiConnected } = useAccount();
  const connectedChainId = useChainId();
  const { preferredChainId } = useChainPreference();
  const globalChainId = wagmiConnected ? connectedChainId : preferredChainId;

  // Local filter: "all" by default so users see every chain's vault
  const [filterChain, setFilterChain] = useState<number | "all">("all");
  const [selected, setSelected] = useState<{ name: string; asset: string; address: `0x${string}`; mode: "deposit" | "redeem" } | null>(null);

  const visibleVaults = filterChain === "all"
    ? VAULTS
    : VAULTS.filter((v) => v.chainId === filterChain);

  return (
    <div>
      <div className="section-header">
        <h2>Earn · Treasury Vaults</h2>
        <p>One vault per chain. Deposit USDC or USDT — both are accepted into the same vault. Filter by chain or view all.</p>
      </div>

      <div style={{ marginTop: 16, marginBottom: 8 }}>
        <label style={{ fontSize: 13, marginRight: 8 }}>Filter chain:</label>
        <select
          value={filterChain}
          onChange={(e) => setFilterChain(e.target.value === "all" ? "all" : Number(e.target.value))}
          style={{ background: "#1a1a2e", color: "#fff", border: "1px solid #333", borderRadius: 6, padding: "6px 10px" }}
        >
          <option value="all">All chains</option>
          {Object.values(ADDRESS_BOOK).map((c) => (
            <option key={c.chainId} value={c.chainId}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="table" style={{ marginTop: 16 }}>
        <div className="table-header">
          <span>Chain</span>
          <span>Vault</span>
          <span>Accepted Assets</span>
          <span>Est. APY</span>
          <span>Rate Type</span>
          <span>Pool TVL</span>
          <span></span>
        </div>
        {visibleVaults.length === 0 && (
          <div className="table-row">
            <span style={{ color: "#888", gridColumn: "1 / -1" }}>No vault for this filter.</span>
          </div>
        )}
        {visibleVaults.map((vault) => {
          const addrs = ADDRESS_BOOK[vault.chainId];
          const vaultAddress = (vault.address || addrs?.vault || "0x0000000000000000000000000000000000000000") as `0x${string}`;
          const assetsLabel = vault.acceptedAssets.filter(a => a === "USDC" || a === "USDT").join(" / ") || vault.acceptedAssets.join(" / ");
          return (
            <div className="table-row" key={vault.chainId}>
              <span style={{ fontWeight: 600 }}>{addrs?.name || "—"}</span>
              <div>
                <div className="vault-name">{vault.name}</div>
                <div className="vault-sub">{vault.symbol}</div>
              </div>
              <span style={{ fontWeight: 500 }}>{assetsLabel}</span>
              <span style={{ color: "#4ade80" }}>5.2%</span>
              <span style={{ fontSize: 12, color: "#aaa" }}>Variable (LP fees + lending)</span>
              <span title="Total assets deposited in this vault by all users">—</span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn-sm"
                  onClick={() => setSelected({ name: vault.name, asset: "USDC / USDT", address: vaultAddress, mode: "deposit" })}
                  disabled={!isConnected}
                >
                  Deposit
                </button>
                <button
                  className="btn-sm"
                  onClick={() => setSelected({ name: vault.name, asset: vault.symbol, address: vaultAddress, mode: "redeem" })}
                  disabled={!isConnected}
                >
                  Redeem
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {!isConnected && (
        <p className="empty-note">Connect your wallet to deposit or redeem.</p>
      )}

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        <strong>Pool TVL</strong> is the total value of all deposits in the vault (not your personal balance). APY is variable and comes from lending interest plus liquidity-pool fees on RWA strategies. Vault shares give a redemption claim. Payouts are not guaranteed. USDC and USDT are treated equally within each chain's vault.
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
