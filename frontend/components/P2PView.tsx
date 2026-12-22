"use client";

export default function P2PView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <h2>P2P · Collateralized Loans</h2>
        <p>Create or accept a fixed-term lend or borrow offer with custom amount, APR, maturity, and collateral. Funded directly, not through a shared pool.</p>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Create Offer</h3>
          <div className="form">
            <label>Amount</label>
            <input type="number" placeholder="0.00" disabled={!isConnected} />
            <label>APR (%)</label>
            <input type="number" placeholder="5.0" disabled={!isConnected} />
            <label>Maturity (days)</label>
            <input type="number" placeholder="30" disabled={!isConnected} />
            <label>Type</label>
            <select disabled={!isConnected}>
              <option>Lend</option>
              <option>Borrow</option>
            </select>
            <button className="btn-sm" style={{ marginTop: 12 }} disabled={!isConnected}>Submit Offer</button>
          </div>
        </div>
        <div className="card">
          <h3>Open Offers</h3>
          <p style={{ color: "#94a3b8", fontSize: "0.9rem" }}>No open offers yet.</p>
        </div>
      </div>

      {!isConnected && (
        <p className="empty-note">Connect your wallet to create or accept direct loan offers.</p>
      )}

      <p className="disclaimer">
        A planned secondary market will let a lender sell part of the repayment claim without closing the loan. Collateral rights follow the transferred claim.
      </p>
    </div>
  );
}
