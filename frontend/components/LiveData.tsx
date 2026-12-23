"use client";

import { useEffect, useState } from "react";

type Pool = { name: string; apy: number; tvl: string; source: string };
type Asset = { id: string; name: string; price: number; ath: number; atl: number; volatility: number };

export default function LiveData() {
  const [pools, setPools] = useState<Pool[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        // CoinGecko for ATH/ATL/volatility proxy
        const cg = await fetch(
          "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=tether,usd-coin,ethereum,bitcoin&order=market_cap_desc&sparkline=false&price_change_percentage=24h"
        ).then((r) => r.json());

        const mapped: Asset[] = (cg || []).map((c: any) => ({
          id: c.id,
          name: c.name,
          price: c.current_price,
          ath: c.ath,
          atl: c.atl,
          volatility: Math.abs(c.price_change_percentage_24h || 0),
        }));
        setAssets(mapped);

        // Illustrative pool APYs (replace with The Graph / Uniswap API in production)
        setPools([
          { name: "USDC-USDT Uniswap v3", apy: 1.5, tvl: "$180M", source: "Uniswap" },
          { name: "USDC-USDT PancakeSwap", apy: 0.4, tvl: "$95M", source: "PancakeSwap" },
          { name: "OUSG Ondo", apy: 4.9, tvl: "$650M", source: "Ondo" },
          { name: "syrupUSDC Maple", apy: 5.2, tvl: "$420M", source: "Maple" },
        ]);
      } catch {
        // fallback static
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <p style={{ color: "#888" }}>Loading live data…</p>;

  return (
    <div>
      <h3 style={{ marginBottom: 12 }}>Live Pool APYs</h3>
      <div className="table">
        <div className="table-header">
          <span>Pool</span><span>APY</span><span>TVL</span><span>Source</span>
        </div>
        {pools.map((p) => (
          <div className="table-row" key={p.name}>
            <span>{p.name}</span>
            <span style={{ color: "#4ade80" }}>{p.apy}%</span>
            <span>{p.tvl}</span>
            <span>{p.source}</span>
          </div>
        ))}
      </div>

      <h3 style={{ margin: "24px 0 12px" }}>Asset Context (ATH / ATL / 24h move)</h3>
      <div className="table">
        <div className="table-header">
          <span>Asset</span><span>Price</span><span>ATH</span><span>ATL</span><span>24h %</span>
        </div>
        {assets.map((a) => (
          <div className="table-row" key={a.id}>
            <span>{a.name}</span>
            <span>${a.price?.toLocaleString()}</span>
            <span>${a.ath?.toLocaleString()}</span>
            <span>${a.atl?.toLocaleString()}</span>
            <span style={{ color: a.volatility > 2 ? "#f87171" : "#4ade80" }}>{a.volatility.toFixed(2)}%</span>
          </div>
        ))}
      </div>
      <p style={{ marginTop: 12, fontSize: 12, color: "#888" }}>
        Prices from CoinGecko. Pool APYs are illustrative; production should pull from Uniswap/PancakeSwap subgraphs or official APIs.
      </p>
    </div>
  );
}
