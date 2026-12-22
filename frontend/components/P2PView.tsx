"use client";

export default function P2PView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <div>
          <h2>P2P · Collateralized Loans</h2>
          <p>
            Create or accept a fixed-term lend or borrow offer with a custom amount, APR, maturity, collateral, and default terms.
            Each loan is funded directly, not through a shared pool.
          </p>
        </div>
      </div>

      {!isConnected ? (
        <div className="empty-state">
          <p>Connect your wallet to create or accept direct collateralized loan offers.</p>
        </div>
      ) : (
        <div className="grid-2">
          <div className="card">
            <h3>Create Offer</h3>
            <div className="form">
              <label>Amount</label>
              <input type="number" placeholder="0.00" />
              <label>APR (%)</label>
              <input type="number" placeholder="5.0" />
              <label>Maturity (days)</label>
              <input type="number" placeholder="30" />
              <label>Type</label>
              <select>
                <option>Lend</option>
                <option>Borrow</option>
              </select>
              <button className="btn-primary" style={{ marginTop: 8 }}>Submit Offer</button>
            </div>
          </div>
          <div className="card">
            <h3>Open Offers</h3>
            <p style={{ color: "#8b9bb4", fontSize: "0.9rem" }}>No open offers yet.</p>
            <p style={{ color: "#64748b", fontSize: "0.8rem", marginTop: 16, lineHeight: 1.5 }}>
              A planned secondary market will let a lender sell part of the repayment claim (e.g. 10%) without closing the loan. 
              Collateral rights follow the transferred claim. Discounted conversion into collateral is separate from selling collateral to repay in stablecoins.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
