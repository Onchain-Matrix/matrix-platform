"use client";

export default function P2PView({ isConnected }: { isConnected: boolean }) {
  return (
    <div>
      <div className="section-header">
        <h2>P2P · Collateralized Loans</h2>
        <p>Create or accept a fixed-term lend or borrow offer with custom amount, APR, maturity, and collateral. Each loan is funded directly, not through a shared pool.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <div className="card">
          <h3>Open Offers</h3>
          <div style={{ marginTop: 12, color: "#888" }}>
            <p>No open offers yet.</p>
            <p style={{ marginTop: 8, fontSize: 13 }}>Create an offer to lend or borrow with custom terms.</p>
          </div>
        </div>

        <div className="card">
          <h3>Create Offer</h3>
          <div style={{ marginTop: 12 }}>
            <label style={{ fontSize: 13 }}>Type</label>
            <select style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
              <option>Lend</option>
              <option>Borrow</option>
            </select>
            <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Amount</label>
            <input type="number" placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
            <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>APR %</label>
            <input type="number" placeholder="5.0" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
            <button disabled={!isConnected} style={{ marginTop: 16, width: "100%", padding: 10, background: "#4f46e5", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>
              {isConnected ? "Create Offer" : "Connect Wallet"}
            </button>
          </div>
        </div>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        The planned secondary market lets a lender sell part of the repayment claim without closing the loan. Collateral rights follow the transferred claim.
      </p>
    </div>
  );
}
