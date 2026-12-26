"use client";

export default function HowItWorks() {
  return (
    <div style={{ marginTop: 48, padding: "32px 0" }}>
      <h2 style={{ fontSize: 28, marginBottom: 8 }}>How Onchain Matrix Works</h2>
      <p style={{ color: "#aaa", marginBottom: 32 }}>Transparent, on-chain credit with redundancy and automated rates.</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div className="card">
          <h3>Upgradeable Contracts (UUPS Proxy)</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            Market and Vault are deployed behind UUPS proxies. Users always interact with the same proxy address.
            The owner can upgrade the logic later without migrating balances or changing the address in the frontend.
            This is the same pattern used by most audited lending protocols.
          </p>
        </div>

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
            Interest is accrued on every user action. Supplied assets grow; borrows grow.
            Index-based accounting distributes interest proportionally to all suppliers and borrowers.
          </p>
        </div>

        <div className="card">
          <h3>Health Factor & Isolation</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            Each market is isolated. You can only borrow against the collateral accepted by that market.
            The health factor must stay above 1.0. If it drops below, the position can be liquidated.
            Liquidation is limited to 50% of the debt per transaction with a 5% incentive.
          </p>
        </div>

        <div className="card">
          <h3>Treasury Vaults (ERC-4626)</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            Deposit USDC or USDT into a chain-specific vault and receive vault shares.
            The vault supplies into the market. Share price rises as interest accrues.
            Redemption is at net asset value. Available liquidity settles immediately.
          </p>
        </div>

        <div className="card">
          <h3>Current Live Deployments</h3>
          <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>
            <strong>Sepolia</strong>: upgradeable Market + Vault proxies are live.<br />
            <strong>BNB Testnet</strong>: older non-upgradeable contracts are live (can be replaced later).<br />
            Mainnet chains are ready to deploy via the same GitHub Actions workflow.
          </p>
        </div>
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#666" }}>
        All contracts are owned by the same deployer address. Upgrades, oracle changes, and pause are controlled by that owner.
        Chainlink Automation can be added later for liquidations or rebalancing.
      </p>
    </div>
  );
}
