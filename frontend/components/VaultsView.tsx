"use client";

export default function VaultsView({ isConnected }: { isConnected: boolean }) {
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
        <div className="table-row">
          <div>
            <div className="vault-name">Matrix USDC</div>
            <div className="vault-sub">Stablecoin + RWA vault</div>
          </div>
          <span>USDC</span>
          <span>—</span>
          <div>
            <div className="nav-val">$1.0872</div>
            <div className="nav-change">+2.41%</div>
          </div>
          <button className="btn-sm" disabled={!isConnected}>Deposit</button>
        </div>
        <div className="table-row">
          <div>
            <div className="vault-name">Matrix USDT</div>
            <div className="vault-sub">Stablecoin + RWA vault</div>
          </div>
          <span>USDT</span>
          <span>—</span>
          <div>
            <div className="nav-val">$1.0635</div>
            <div className="nav-change">+1.98%</div>
          </div>
          <button className="btn-sm" disabled={!isConnected}>Deposit</button>
        </div>
      </div>

      {!isConnected && (
        <p className="empty-note">Connect your wallet to deposit into managed vaults.</p>
      )}

      <p className="disclaimer">
        Vault shares give a redemption claim and eligibility for Stablecoin Airdrops from realized surplus after losses, costs, and reserves. Payouts are not guaranteed. Redemptions settle at net asset value.
      </p>
    </div>
  );
}
