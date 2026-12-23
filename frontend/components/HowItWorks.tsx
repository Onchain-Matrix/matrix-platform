"use client";

export default function HowItWorks() {
  return (
    <div style={{ marginTop: 48, padding: "32px 0" }}>
      <h2 style={{ fontSize: 28, marginBottom: 8 }}>How Onchain Matrix Works</h2>
      <p style={{ color: "#aaa", marginBottom: 32 }}>Transparent, on-chain credit with redundancy and automated rates.</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div className="card">
          <h3>DualOracle Redundancy</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            Every market uses a <strong>DualOracle</strong>. It reads two independent price feeds (primary Chainlink + secondary). 
            If both are fresh and agree within 2%, it uses the primary. If one fails, it falls back to the other. 
            If they diverge too far, the oracle reverts — protecting the protocol from bad prices.
          </p>
        </div>

        <div className="card">
          <h3>Interest Accrual</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            An <strong>InterestRateModel</strong> sets the borrow rate based on utilization (borrowed / supplied). 
            Interest is accrued on every user action (<code>supply</code>, <code>borrow</code>, <code>repay</code>, etc.). 
            Supplied assets grow; borrows grow. No off-chain keeper is required for basic accrual.
          </p>
        </div>

        <div className="card">
          <h3>Chainlink Price Feeds</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            Primary prices come from Chainlink aggregators. Feeds are checked for freshness (updated within the last hour). 
            Decimals are normalized to 18. For production, secondary feeds can be Pyth, Redstone, or another Chainlink pair for true redundancy.
          </p>
        </div>

        <div className="card">
          <h3>Health Factor & Isolation</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            Each market is isolated. You can only borrow against the collateral accepted by that market. 
            The health factor must stay above 1.0. If it drops below, the position can be liquidated. 
            Max LTV is set conservatively (~62% for equities, higher for gold).
          </p>
        </div>

        <div className="card">
          <h3>Treasury Vaults (ERC-4626)</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            Deposit USDC or USDT into a chain-specific vault and receive vault shares. 
            The vault allocates across approved strategies. Shares represent a claim on the vault's assets. 
            Redemption is at net asset value; available cash settles immediately, the rest may queue.
          </p>
        </div>

        <div className="card">
          <h3>Same Deployer, All EVM Chains</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            All contracts are deployed from the same address across Ethereum, BNB Chain, Base, and testnets. 
            This keeps ownership and upgrades consistent. The frontend reads the correct market and vault addresses per chain from the address book.
          </p>
        </div>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#666" }}>
        Chainlink Automation can be added later for periodic tasks (e.g. liquidations, vault rebalancing). Core interest accrual and health checks already run on-chain without it.
      </p>
    </div>
  );
}
