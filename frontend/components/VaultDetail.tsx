"use client";

import { useState, useMemo } from "react";

type Chain = "ethereum" | "bnb";

interface Constituent {
  rank: number;
  name: string;
  symbol: string;
  baseWeight: number;
  currentWeight: number;
  quantity: string;
  poolLink: string;
}

const VAULTS: Record<Chain, {
  name: string;
  ticker: string;
  provider: string;
  inception: string;
  aum: string;
  apy: number;
  airdropYield: string;
  assets: Constituent[];
}> = {
  ethereum: {
    name: "Ethereum Vault",
    ticker: "OMETH",
    provider: "Onchain Matrix",
    inception: "August 15, 2026",
    aum: "$4.2M",
    apy: 13.4,
    airdropYield: "13.4% annualized (quarterly airdrops)",
    assets: [
      { rank: 1, name: "NVIDIA", symbol: "NVDAon", baseWeight: 8.2, currentWeight: 8.5, quantity: "1,240", poolLink: "https://app.uniswap.org/explore/pools" },
      { rank: 2, name: "Tesla", symbol: "TSLAon", baseWeight: 6.1, currentWeight: 5.9, quantity: "890", poolLink: "https://app.uniswap.org/explore/pools" },
      { rank: 3, name: "Oracle", symbol: "ORCLon", baseWeight: 4.5, currentWeight: 4.7, quantity: "620", poolLink: "https://app.uniswap.org/explore/pools" },
      { rank: 4, name: "Microsoft", symbol: "MSFTon", baseWeight: 3.8, currentWeight: 3.6, quantity: "410", poolLink: "https://app.uniswap.org/explore/pools" },
      { rank: 5, name: "Apple", symbol: "AAPLon", baseWeight: 3.2, currentWeight: 3.4, quantity: "380", poolLink: "https://app.uniswap.org/explore/pools" },
      { rank: 6, name: "Amazon", symbol: "AMZNon", baseWeight: 2.9, currentWeight: 2.8, quantity: "290", poolLink: "https://app.uniswap.org/explore/pools" },
      { rank: 7, name: "PAX Gold", symbol: "PAXG", baseWeight: 2.4, currentWeight: 2.5, quantity: "85", poolLink: "https://app.uniswap.org/explore/pools" },
      { rank: 8, name: "Idle USDC", symbol: "USDC", baseWeight: 68.9, currentWeight: 68.6, quantity: "2,890,000", poolLink: "" },
    ],
  },
  bnb: {
    name: "BNB Vault",
    ticker: "OMBNB",
    provider: "Onchain Matrix",
    inception: "August 15, 2026",
    aum: "$1.8M",
    apy: 18.7,
    airdropYield: "18.7% annualized (quarterly airdrops)",
    assets: [
      { rank: 1, name: "NVIDIA", symbol: "NVDAB", baseWeight: 7.4, currentWeight: 7.8, quantity: "920", poolLink: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
      { rank: 2, name: "Tesla", symbol: "TSLAB", baseWeight: 5.6, currentWeight: 5.4, quantity: "640", poolLink: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
      { rank: 3, name: "SOXL", symbol: "SOXLB", baseWeight: 4.2, currentWeight: 4.5, quantity: "310", poolLink: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
      { rank: 4, name: "QQQ", symbol: "QQQB", baseWeight: 3.1, currentWeight: 3.0, quantity: "280", poolLink: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
      { rank: 5, name: "S&P 500", symbol: "SPCXB", baseWeight: 2.8, currentWeight: 2.9, quantity: "195", poolLink: "https://pancakeswap.finance/liquidity/pools?chain=bsc" },
      { rank: 6, name: "Idle USDT", symbol: "USDT", baseWeight: 76.9, currentWeight: 76.4, quantity: "1,370,000", poolLink: "" },
    ],
  },
};

const PERIODS = ["1M", "3M", "6M", "1Y", "All"] as const;

function generateChartData(period: string) {
  const points = period === "1M" ? 30 : period === "3M" ? 90 : period === "6M" ? 180 : period === "1Y" ? 365 : 150;
  const data: number[] = [];
  let v = 100;
  for (let i = 0; i < points; i++) {
    v += (Math.random() - 0.42) * 0.8;
    data.push(Math.max(95, v));
  }
  return data;
}

function MiniChart({ data }: { data: number[] }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 600;
  const h = 200;
  const step = w / (data.length - 1);
  const points = data.map((v, i) => `${i * step},${h - ((v - min) / range) * (h - 20) - 10}`).join(" ");
  const area = `0,${h} ${points} ${w},${h}`;
  const ret = ((data[data.length - 1] - data[0]) / data[0]) * 100;
  return (
    <div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
        <defs>
          <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ade80" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#4ade80" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#chartGrad)" />
        <polyline points={points} fill="none" stroke="#4ade80" strokeWidth="2" />
      </svg>
      <div style={{ textAlign: "right", fontSize: 13, color: ret >= 0 ? "#4ade80" : "#f87171", marginTop: 4 }}>
        {ret >= 0 ? "+" : ""}{ret.toFixed(1)}%
      </div>
    </div>
  );
}

export default function VaultDetail({ chain, onBack }: { chain: Chain; onBack: () => void }) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("All");
  const [tab, setTab] = useState<"composition" | "constituents" | "about">("constituents");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [stable, setStable] = useState<"USDC" | "USDT">(chain === "bnb" ? "USDT" : "USDC");
  const [amount, setAmount] = useState("");

  const vault = VAULTS[chain];
  const chartData = useMemo(() => generateChartData(period), [period]);

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", color: "#fff" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <button onClick={onBack} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 13, marginBottom: 8 }}>← Back</button>
          <div style={{ fontSize: 12, color: "#888", letterSpacing: 1, textTransform: "uppercase" }}>Model Provider · {vault.provider}</div>
          <h1 style={{ fontSize: 36, fontWeight: 600, margin: "4px 0" }}>{vault.name}</h1>
          <div style={{ fontSize: 14, color: "#aaa" }}>{vault.ticker} · Inception {vault.inception}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 12, color: "#888" }}>AUM</div>
          <div style={{ fontSize: 28, fontWeight: 600 }}>{vault.aum}</div>
          <div style={{ fontSize: 14, color: "#4ade80", marginTop: 4 }}>{vault.apy}% APY</div>
          <div style={{ fontSize: 12, color: "#888" }}>{vault.airdropYield}</div>
        </div>
      </div>

      {/* Chart */}
      <div style={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 12, padding: 20, marginBottom: 24 }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              style={{
                padding: "6px 14px",
                background: period === p ? "#fff" : "transparent",
                color: period === p ? "#000" : "#aaa",
                border: "1px solid #333",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              {p}
            </button>
          ))}
        </div>
        <MiniChart data={chartData} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24 }}>
        {/* Left: Tabs */}
        <div>
          <div style={{ display: "flex", gap: 24, borderBottom: "1px solid #222", marginBottom: 16 }}>
            {(["constituents", "composition", "about"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  background: "none",
                  border: "none",
                  color: tab === t ? "#fff" : "#888",
                  padding: "10px 0",
                  cursor: "pointer",
                  borderBottom: tab === t ? "2px solid #fff" : "2px solid transparent",
                  fontWeight: tab === t ? 600 : 400,
                  textTransform: "capitalize",
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "constituents" && (
            <div style={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "40px 1.5fr 80px 90px 90px 100px 60px", padding: "12px 16px", fontSize: 11, color: "#888", borderBottom: "1px solid #222" }}>
                <div>#</div>
                <div>Name</div>
                <div>Symbol</div>
                <div>Base</div>
                <div>Current</div>
                <div>Quantity</div>
                <div></div>
              </div>
              {vault.assets.map((a) => (
                <div key={a.rank} style={{ display: "grid", gridTemplateColumns: "40px 1.5fr 80px 90px 90px 100px 60px", padding: "12px 16px", fontSize: 13, borderBottom: "1px solid #1a1a1a", alignItems: "center" }}>
                  <div style={{ color: "#888" }}>{a.rank}</div>
                  <div>{a.name}</div>
                  <div style={{ color: "#aaa" }}>{a.symbol}</div>
                  <div>{a.baseWeight}%</div>
                  <div style={{ color: a.currentWeight > a.baseWeight ? "#4ade80" : "#fff" }}>{a.currentWeight}%</div>
                  <div>{a.quantity}</div>
                  <div>
                    {a.poolLink && (
                      <a href={a.poolLink} target="_blank" rel="noreferrer" style={{ color: "#6366f1", fontSize: 12 }}>Pool</a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "composition" && (
            <div style={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 12, padding: 20 }}>
              <p style={{ color: "#aaa", fontSize: 14, lineHeight: 1.6 }}>
                This vault holds a dynamic basket of tokenized stocks, commodities, and metals on {chain === "bnb" ? "BNB Chain" : "Ethereum"}. Positions are sized against liquidity depth and drawdown limits. Most holdings stay under 5%. Preferred range is ±20% concentrated around current price. Idle stablecoins remain unallocated until an eligible book passes the gates.
              </p>
              <div style={{ marginTop: 16 }}>
                {vault.assets.filter(a => a.symbol !== "USDC" && a.symbol !== "USDT").map((a) => (
                  <div key={a.symbol} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                    <div style={{ width: 80, fontSize: 13 }}>{a.symbol}</div>
                    <div style={{ flex: 1, height: 8, background: "#222", borderRadius: 4 }}>
                      <div style={{ width: `${a.currentWeight * 4}%`, height: "100%", background: "#6366f1", borderRadius: 4 }} />
                    </div>
                    <div style={{ width: 50, textAlign: "right", fontSize: 13 }}>{a.currentWeight}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "about" && (
            <div style={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 12, padding: 20, color: "#aaa", fontSize: 14, lineHeight: 1.7 }}>
              <p><strong style={{ color: "#fff" }}>Model Provider:</strong> {vault.provider}</p>
              <p><strong style={{ color: "#fff" }}>Inception:</strong> {vault.inception}</p>
              <p><strong style={{ color: "#fff" }}>Strategy:</strong> Provide liquidity to tokenized RWA pools on {chain === "bnb" ? "BNB Chain" : "Ethereum"} and earn trading fees. Surplus is distributed quarterly as airdrops to vault share holders.</p>
              <p><strong style={{ color: "#fff" }}>Yield:</strong> {vault.airdropYield}. Not guaranteed. Principal is the primary objective.</p>
              <p><strong style={{ color: "#fff" }}>Token:</strong> Buy {vault.ticker} with {chain === "bnb" ? "USDT" : "USDC"}. Redeem anytime at NAV. Redemptions may queue if liquidity is deployed.</p>
            </div>
          )}
        </div>

        {/* Right: Buy/Sell */}
        <div style={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 12, padding: 20, height: "fit-content" }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <button onClick={() => setSide("buy")} style={{ flex: 1, padding: 10, background: side === "buy" ? "#4ade80" : "#222", color: side === "buy" ? "#000" : "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>Buy</button>
            <button onClick={() => setSide("sell")} style={{ flex: 1, padding: 10, background: side === "sell" ? "#f87171" : "#222", color: side === "sell" ? "#fff" : "#aaa", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>Sell</button>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, color: "#888" }}>Asset</label>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              {(chain === "bnb" ? ["USDT", "USDC"] : ["USDC", "USDT"]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStable(s as "USDC" | "USDT")}
                  style={{
                    flex: 1,
                    padding: 8,
                    background: stable === s ? "#fff" : "#1a1a1a",
                    color: stable === s ? "#000" : "#aaa",
                    border: "1px solid #333",
                    borderRadius: 6,
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: "#888" }}>Amount</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              style={{ width: "100%", padding: 12, marginTop: 6, background: "#111", border: "1px solid #333", borderRadius: 6, color: "#fff", fontSize: 16 }}
            />
          </div>

          <button
            style={{
              width: "100%",
              padding: 14,
              background: side === "buy" ? "#4ade80" : "#f87171",
              color: side === "buy" ? "#000" : "#fff",
              border: "none",
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 15,
              cursor: "pointer",
            }}
          >
            Connect Wallet
          </button>

          <div style={{ marginTop: 16, fontSize: 12, color: "#666", lineHeight: 1.5 }}>
            You receive {vault.ticker} shares. These represent a claim on the vault's liquidity positions across tokenized RWAs on {chain === "bnb" ? "BNB Chain" : "Ethereum"}.
          </div>
        </div>
      </div>
    </div>
  );
}
