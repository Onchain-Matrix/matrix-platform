"use client";

import { useEffect, useState } from "react";
import { usePublicClient, useAccount } from "wagmi";
import { getAddresses } from "../config/addresses";

type Event = { type: string; user: string; amount: string; tx: string };

export default function History() {
  const { address, chainId } = useAccount();
  const client = usePublicClient();
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    async function load() {
      if (!client || !chainId) return;
      const addrs = getAddresses(chainId);
      if (!addrs?.market) return;

      // Simple recent logs scan (production should use a subgraph or indexer)
      try {
        const logs = await client.getLogs({
          address: addrs.market,
          fromBlock: "earliest",
          toBlock: "latest",
        });
        // Placeholder parsing — real implementation decodes events
        setEvents(logs.slice(-10).map((l) => ({
          type: "Event",
          user: l.topics[1] ? `0x${l.topics[1].slice(26)}` : "—",
          amount: "—",
          tx: l.transactionHash,
        })));
      } catch {
        setEvents([]);
      }
    }
    load();
  }, [client, chainId, address]);

  return (
    <div>
      <h3>Recent Market Events</h3>
      {events.length === 0 ? (
        <p style={{ color: "#888", marginTop: 8 }}>No events yet or indexer not configured. Production should use The Graph or a dedicated indexer.</p>
      ) : (
        <div className="table" style={{ marginTop: 12 }}>
          <div className="table-header"><span>Type</span><span>User</span><span>Amount</span><span>Tx</span></div>
          {events.map((e, i) => (
            <div className="table-row" key={i}>
              <span>{e.type}</span>
              <span>{e.user.slice(0, 8)}…</span>
              <span>{e.amount}</span>
              <span>{e.tx.slice(0, 10)}…</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
