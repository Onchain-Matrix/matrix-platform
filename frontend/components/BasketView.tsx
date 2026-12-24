"use client";

export default function BasketView() {
  return (
    <div>
      <div className="section-header">
        <h2>RWA Basket · Allocation Policy</h2>
        <p>Tokenized stocks, commodities, and metals that pass depth and price gates on the deposit chain. Yield is the trading fee. Principal is the goal.</p>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <h3>How Allocation Works</h3>
        <ul style={{ marginTop: 12, paddingLeft: 20, lineHeight: 1.7, color: "#ccc" }}>
          <li>Chain is fixed by where the stablecoin was deposited. No bridging.</li>
          <li>USDC vault uses USDC pairs only. USDT vault uses USDT pairs only.</li>
          <li>Any tokenized stock, commodity, or metal whose book on this chain passes the depth and price gates is eligible. Not a fixed blue-chip list.</li>
          <li>The deepest real book on that chain that still passes the gates is selected. Brand is not a reason.</li>
          <li>Size is drawdown target times the 8% pool cap. Never the whole vault. Never fixed weights.</li>
          <li>Actions: add (one bite), trim, harvest (bank the gain), close, or hold. Idle cash stays idle if no book passes.</li>
          <li>No yield chase. A thin book with a high printed rate is closed.</li>
        </ul>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Example Eligible Names (when books pass)</h3>
        <p style={{ marginTop: 8, fontSize: 14, color: "#aaa" }}>
          NVDAon, TSLAon, MSFTon, AAPLon, AMZNon, GOOGLon, PAXG, XAUT, and others — only if their pool on the deposit chain has sufficient TVL, 2% depth, and a reliable price source. Open on one chain never opens it on another.
        </p>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#888" }}>
        The vault does not chase a fixed list or equal weights. It holds idle cash until a name on the deposit chain passes the gates, then sizes a position against drawdown and the 8% pool cap. Fees are swept to idle. User does not pick the name.
      </p>
    </div>
  );
}
