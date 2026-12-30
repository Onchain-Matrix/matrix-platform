"use client";

import { useAccount, useChainId, useReadContract } from "wagmi";
import { ADDRESS_BOOK } from "../config/addresses";
import { MATRIX_MARKET_ABI, MATRIX_FACTORY_ABI } from "../config/contracts";

export default function MarketsView() {
  const chainId = useChainId();
  const { address } = useAccount();
  const book = ADDRESS_BOOK[chainId];
  const factory = book?.factory;

  const { data: markets } = useReadContract({
    address: factory,
    abi: MATRIX_FACTORY_ABI,
    functionName: "getDeployedMarkets",
    query: { enabled: !!factory && factory !== "0x0000000000000000000000000000000000000000" },
  });

  const marketList = (markets as `0x${string}`[]) || [];

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: "0 auto" }}>
      <h2 style={{ marginBottom: 8 }}>Multi-Market Overview</h2>
      <p style={{ color: "#888", fontSize: 14, marginBottom: 16 }}>
        Isolated markets deployed via MatrixFactory. Risk indicators update live from on-chain state.
      </p>
      {marketList.length === 0 ? (
        <div style={{ padding: 32, border: "1px dashed #333", borderRadius: 12, textAlign: "center", color: "#666" }}>
          No markets discovered. Deploy via factory or update address book.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {marketList.map((m) => (
            <MarketCard key={m} market={m} />
          ))}
        </div>
      )}
      {book?.market && book.market !== "0x0000000000000000000000000000000000000000" && marketList.length === 0 && (
        <MarketCard market={book.market} />
      )}
    </div>
  );
}

function MarketCard({ market }: { market: `0x${string}` }) {
  const { data: details } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getMarketDetails",
  });
  const { data: symbols } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getSymbols",
  });
  const { data: risk } = useReadContract({
    address: market,
    abi: MATRIX_MARKET_ABI,
    functionName: "getRiskIndicators",
  });

  const d = details as [bigint, bigint, bigint, bigint, bigint] | undefined;
  const s = symbols as [string, string] | undefined;
  const r = risk as [bigint, bigint, bigint, bigint] | undefined;

  const fmt = (v?: bigint) => (v ? (Number(v) / 1e18).toFixed(2) : "—");

  return (
    <div style={{ border: "1px solid #222", borderRadius: 12, padding: 16, background: "#0a0a0a" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>{s ? `${s[0]} / ${s[1]}` : market.slice(0, 10) + "..."}</strong>
        <span style={{ fontSize: 12, color: "#888" }}>{market.slice(0, 6)}...{market.slice(-4)}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginTop: 12, fontSize: 13 }}>
        <div><div style={{ color: "#888" }}>Supply</div><div>{fmt(d?.[0])}</div></div>
        <div><div style={{ color: "#888" }}>Borrow</div><div>{fmt(d?.[1])}</div></div>
        <div><div style={{ color: "#888" }}>Util</div><div>{d ? (Number(d[2]) / 1e16).toFixed(1) + "%" : "—"}</div></div>
        <div><div style={{ color: "#888" }}>LLTV</div><div>{d ? (Number(d[3]) / 1e16).toFixed(0) + "%" : "—"}</div></div>
        <div><div style={{ color: "#888" }}>Reserves</div><div>{fmt(r?.[2])}</div></div>
        <div><div style={{ color: "#888" }}>Available</div><div>{fmt(r?.[3])}</div></div>
      </div>
    </div>
  );
}
