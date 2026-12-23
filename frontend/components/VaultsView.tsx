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
  const selectedChainId = wagmiConnected ? connectedChainId : preferredChainId;

  const [selected, setSelected] = useState<{ name: string; asset: string; address: `0x${string}`; mode: "deposit" | "redeem" } | null>(null);

  const visibleVaults = VAULTS.filter((v) => v.chainId === selectedChainId);

  return (
    <div>
      <div className="section-header">
        <h2>Earn · Managed Vaults</h2>
        <p>One vault per chain. Deposit USDC or USDT — both are accepted into the same vault. The list filters to the chain you select.</p>
      </div>

      <div className="table" style={{ marginTop: 24 }}>
        <div className="table-header">
          <span>Chain</span>
          <span>Vault</span>
          <span>Accepted Assets</span>
          <span>Est. APY</span>
          <span>Deposits</span>
          <span>NAV</span>
          <span></span>
        </div>
        {visibleVaults.length === 0 && (
          <div className="table-row">
            <span style={{ color: "#888", gridColumn: "1 / -1" }}>No vault for this chain yet.</span>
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
              <span style={{ color: "#4ade80" }}>4.8%</span>
              <span>—</span>
              <div>
                <div className="nav-val">—</div>
                <div className="nav-change">—</div>
              </div>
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
        Vault shares give a redemption claim and eligibility for Stablecoin Airdrops from realized surplus after losses, costs, and reserves. Payouts are not guaranteed. One vault per chain — USDC and USDT are treated equally.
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
