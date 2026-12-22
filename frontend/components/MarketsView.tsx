"use client";

import Markets from "./Markets";
import Position from "./Position";
import Actions from "./Actions";

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Lend & Borrow · Markets</h2>
          <p>
            Choose a specific market to supply assets and earn interest, or post approved collateral and borrow against it.
            Isolation depends on the market. Withdraw supplied assets when liquidity allows.
          </p>
        </div>
      </div>

      {!isConnected ? (
        <div className="empty-state">
          <p>Connect your wallet to supply, borrow, or manage positions in isolated markets.</p>
        </div>
      ) : (
        <>
          <Markets />
          <div className="grid-2" style={{ marginTop: 24 }}>
            <Position />
            <Actions />
          </div>
        </>
      )}
    </div>
  );
}
