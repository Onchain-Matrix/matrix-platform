"use client";

export default function VaultsView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Earn · Managed Vaults</h2>
          <p>
            Deposit an approved stablecoin into a chain-specific vault and receive ERC-4626 vault shares.
            The vault manages allocations across approved lending and RWA liquidity strategies. It does not simply pass through one market’s supply rate.
          </p>
        </div>
      </div>

      <div className="metrics-row">
        <div className="metric">
          <span className="metric-label">Total Deposits</span>
          <span className="metric-value">—</span>
        </div>
        <div className="metric">
          <span className="metric-label">Available</span>
          <span className="metric-value">—</span>
        </div>
      </div>

      {!isConnected ? (
        <div className="empty-state">
          <p>Connect your wallet to deposit into managed vaults.</p>
        </div>
      ) : (
        <>
          <div className="table-card">
            <div className="table-header">
              <span>Vault</span>
              <span>Asset</span>
              <span>Deposits</span>
              <span>NAV</span>
              <span></span>
            </div>
            <div className="table-row">
              <span className="vault-name">Matrix USDC</span>
              <span>USDC</span>
              <span>—</span>
              <span>—</span>
              <button className="btn-sm">Deposit</button>
            </div>
            <div className="table-row">
              <span className="vault-name">Matrix USDT</span>
              <span>USDT</span>
              <span>—</span>
              <span>—</span>
              <button className="btn-sm">Deposit</button>
            </div>
          </div>
          <p style={{ fontSize: "0.8rem", color: "#64748b", marginTop: 16, lineHeight: 1.5 }}>
            Vault shares give a redemption claim and eligibility for Stablecoin Airdrops from realized surplus (after losses, costs, and reserves). Payouts are not guaranteed. 
            Redemptions settle at net asset value — available cash immediately, the rest may queue. The amount can be less than the original deposit.
          </p>
        </>
      )}
    </div>
  );
}
