"use client";

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <h2>Lend & Borrow · Isolated Markets</h2>
        <p>Supply assets to earn interest or post approved collateral and borrow against it. Each market is isolated.</p>
      </div>

      <div className="table">
        <div className="table-header">
          <span>Market</span>
          <span>Supply APY</span>
          <span>Borrow APY</span>
          <span>Available</span>
          <span></span>
        </div>
        <div className="table-row">
          <div>
            <div className="vault-name">USDC Market</div>
            <div className="vault-sub">Isolated · Ethereum</div>
          </div>
          <span>—</span>
          <span>—</span>
          <span>—</span>
          <button className="btn-sm" disabled={!isConnected}>Supply</button>
        </div>
        <div className="table-row">
          <div>
            <div className="vault-name">USDT Market</div>
            <div className="vault-sub">Isolated · BNB Chain</div>
          </div>
          <span>—</span>
          <span>—</span>
          <span>—</span>
          <button className="btn-sm" disabled={!isConnected}>Supply</button>
        </div>
      </div>

      {!isConnected && (
        <p className="empty-note">Connect your wallet to supply, borrow, or manage positions.</p>
      )}

      <p className="disclaimer">
        Withdraw supplied assets when market liquidity allows. Isolation depends on the market. Monitor your health factor if borrowing.
      </p>
    </div>
  );
}
