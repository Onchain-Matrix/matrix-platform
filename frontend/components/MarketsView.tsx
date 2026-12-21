"use client";

import Markets from "./Markets";
import Position from "./Position";
import Actions from "./Actions";

export default function MarketsView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Borrow</h2>
          <p>Isolated markets. Supply collateral and borrow against it, or supply liquidity directly.</p>
        </div>
      </div>

      {!isConnected ? (
        <div className="empty-state">
          <p>Connect your wallet to view markets and manage positions.</p>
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
