"use client";

export default function Faucet() {
  return (
    <div className="card" style={{ marginTop: 24 }}>
      <h3>Testnet Tokens</h3>
      <p style={{ color: "#aaa", fontSize: 14, margin: "8px 0 16px" }}>
        Use a public faucet to get test ETH / BNB for gas. For protocol tokens, deploy mock ERC20s or use existing testnet USDC if available.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <a href="https://sepoliafaucet.com" target="_blank" rel="noreferrer" className="btn">Sepolia Faucet</a>
        <a href="https://www.alchemy.com/faucets/ethereum-sepolia" target="_blank" rel="noreferrer" className="btn">Alchemy Sepolia</a>
        <a href="https://testnet.bnbchain.org/faucet-smart" target="_blank" rel="noreferrer" className="btn">BNB Testnet Faucet</a>
      </div>
      <p style={{ marginTop: 12, fontSize: 12, color: "#888" }}>
        After receiving test tokens, approve and deposit into the vault or market on the corresponding chain.
      </p>
    </div>
  );
}
