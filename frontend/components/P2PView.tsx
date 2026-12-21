"use client";

export default function P2PView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <div>
          <h2>P2P</h2>
          <p>Direct proposals. Set custom rates and terms between lenders and borrowers outside the shared market.</p>
        </div>
      </div>

      {!isConnected ? (
        <div className="empty-state">
          <p>Connect your wallet to create or accept P2P proposals.</p>
        </div>
      ) : (
        <div className="grid-2">
          <div className="card">
            <h3>Create Proposal</h3>
            <div className="form">
              <label>Amount</label>
              <input type="number" placeholder="0.00" />
              <label>Rate (APR %)</label>
              <input type="number" placeholder="5.0" />
              <label>Type</label>
              <select>
                <option>Lend</option>
                <option>Borrow</option>
              </select>
              <button className="btn-primary" style={{ marginTop: 8 }}>Submit Proposal</button>
            </div>
          </div>
          <div className="card">
            <h3>Open Proposals</h3>
            <p style={{ color: "#8b9bb4", fontSize: "0.9rem" }}>No open proposals yet.</p>
            <p style={{ color: "#64748b", fontSize: "0.8rem", marginTop: 16 }}>
              Proposals are matched peer-to-peer. Once accepted, funds move according to the agreed terms.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
