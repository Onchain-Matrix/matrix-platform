"use client";

import { useAccount, usePublicClient } from "wagmi";
import { useEffect, useState } from "react";
import { MATRIX_MARKET_ABI, MARKET_ADDRESSES } from "../config/contracts";

type Event = {
  type: string;
  amount: string;
  txHash: string;
  block: number;
};

export default function HistoryView() {
  const { address, chainId } = useAccount();
  const client = usePublicClient();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);

  const market = chainId ? MARKET_ADDRESSES[chainId] : undefined;

  useEffect(() => {
    if (!address || !client || !market || market === "0x0000000000000000000000000000000000000000") return;

    const load = async () => {
      setLoading(true);
      try {
        const logs = await client.getLogs({
          address: market,
          fromBlock: "earliest",
          toBlock: "latest",
        });
        const parsed: Event[] = logs.slice(-20).map((log) => ({
          type: "Event",
          amount: "—",
          txHash: log.transactionHash || "",
          block: Number(log.blockNumber),
        }));
        setEvents(parsed.reverse());
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    };
    load();
  }, [address, client, market]);

  if (!address) return <p className="empty-note">Connect wallet to see your activity.</p>;

  return (
    <div>
      <div className="section-header">
        <h2>Activity History</h2>
        <p>Recent events from the market contract on this chain.</p>
      </div>
      {loading && <p style={{ marginTop: 16 }}>Loading...</p>}
      {!loading && events.length === 0 && <p style={{ marginTop: 16, color: "#888" }}>No events yet on this market.</p>}
      <div className="table" style={{ marginTop: 16 }}>
        <div className="table-header">
          <span>Block</span>
          <span>Type</span>
          <span>Tx</span>
        </div>
        {events.map((e, i) => (
          <div className="table-row" key={i}>
            <span>{e.block}</span>
            <span>{e.type}</span>
            <span style={{ fontSize: 12 }}>
              <a href={`https://etherscan.io/tx/${e.txHash}`} target="_blank" rel="noreferrer" style={{ color: "#6366f1" }}>
                {e.txHash.slice(0, 10)}...
              </a>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
