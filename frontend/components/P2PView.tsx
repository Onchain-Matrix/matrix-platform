"use client";

import { useState } from "react";

export default function P2PView({ isConnected }: { isConnected: boolean }) {
  const [type, setType] = useState<"Lend" | "Borrow">("Lend");
  const [asset, setAsset] = useState<"USDC" | "USDT">("USDC");
  const [amount, setAmount] = useState("");
  const [apr, setApr] = useState("");
  const [collateral, setCollateral] = useState("");
  const [collateralAmount, setCollateralAmount] = useState("");

  return (
    <div>
      <div className="section-header">
        <h2>P2P · Collateralized Loans</h2>
        <p>Create or accept a fixed-term lend or borrow offer. Choose USDC or USDT. Borrowers must post RWA collateral.</p>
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
            <select value={type} onChange={(e) => setType(e.target.value as "Lend" | "Borrow")} style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
              <option value="Lend">Lend</option>
              <option value="Borrow">Borrow</option>
            </select>

            <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Asset</label>
            <select value={asset} onChange={(e) => setAsset(e.target.value as "USDC" | "USDT")} style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }}>
              <option value="USDC">USDC</option>
              <option value="USDT">USDT</option>
            </select>

            <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Amount</label>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />

            <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>APR %</label>
            <input type="number" value={apr} onChange={(e) => setApr(e.target.value)} placeholder="5.0" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />

            {type === "Borrow" && (
              <>
                <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Collateral Token</label>
                <input type="text" value={collateral} onChange={(e) => setCollateral(e.target.value)} placeholder="e.g. NVDAon" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
                <label style={{ display: "block", marginTop: 12, fontSize: 13 }}>Collateral Amount</label>
                <input type="number" value={collateralAmount} onChange={(e) => setCollateralAmount(e.target.value)} placeholder="0.00" style={{ width: "100%", padding: 8, marginTop: 4, background: "#111", color: "#fff", border: "1px solid #333", borderRadius: 6 }} />
              </>
            )}

            <button disabled={!isConnected} style={{ marginTop: 16, width: "100%", padding: 10, background: "#4f46e5", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>
              {isConnected ? "Create Offer" : "Connect Wallet"}
            </button>
          </div>
        </div>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        Lenders choose the stablecoin they offer. Borrowers must post approved RWA collateral. The planned secondary market lets a lender sell part of the repayment claim without closing the loan.
      </p>
    </div>
  );
}
