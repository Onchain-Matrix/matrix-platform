"use client";

export default function VaultsView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Earn</h2>
          <p>Deposit into vaults. The vault allocates to markets and you earn the supply rate passively.</p>
        </div>
      </div>

      <div className="metrics-row">
        <div className="metric">
          <span className="metric-label">Total Deposits</span>
          <span className="metric-value">—</span>
        </div>
        <div className="metric">
          <span className="metric-label">Avg APY</span>
          <span className="metric-value">—</span>
        </div>
      </div>

      {!isConnected ? (
        <div className="empty-state">
          <p>Connect your wallet to deposit into vaults.</p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-header">
            <span>Vault</span>
            <span>Asset</span>
            <span>Deposits</span>
            <span>APY</span>
            <span></span>
          </div>
          <div className="table-row">
            <span className="vault-name">Matrix USDC</span>
            <span>USDC</span>
            <span>—</span>
            <span className="apy">—</span>
            <button className="btn-sm">Deposit</button>
          </div>
          <div className="table-row">
            <span className="vault-name">Matrix WETH</span>
            <span>WETH</span>
            <span>—</span>
            <span className="apy">—</span>
            <button className="btn-sm">Deposit</button>
          </div>
        </div>
      )}
    </div>
  );
}
