"use client";

import { useEffect, useState } from "react";
import { usePublicClient, useAccount } from "wagmi";
import { formatUnits, parseAbiItem } from "viem";
import { getAddresses } from "../config/addresses";

type Event = { type: string; user: string; amount: string; tx: string };

const EVENT_ABIS = [
  parseAbiItem("event Supply(address indexed user, uint256 assets)"),
  parseAbiItem("event Borrow(address indexed user, uint256 assets)"),
  parseAbiItem("event Repay(address indexed user, uint256 assets)"),
  parseAbiItem("event Liquidate(address indexed liquidator, address indexed borrower, uint256 repaid, uint256 seized)"),
];

export default function History() {
  const { address, chainId } = useAccount();
  const client = usePublicClient();
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    async function load() {
      if (!client || !chainId) return;
      const addrs = getAddresses(chainId);
      if (!addrs?.market || addrs.market === "0x0000000000000000000000000000000000000000") return;

      try {
        const latest = await client.getBlockNumber();
        const from = latest > 10000n ? latest - 10000n : 0n;

        const all: Event[] = [];
        for (const abi of EVENT_ABIS) {
          const logs = await client.getLogs({
            address: addrs.market,
            event: abi,
            fromBlock: from,
            toBlock: latest,
          });
          for (const log of logs) {
            const args = log.args as any;
            all.push({
              type: abi.name || "Event",
              user: args.user || args.borrower || "—",
              amount: args.assets ? formatUnits(args.assets, 18) : args.repaid ? formatUnits(args.repaid, 18) : "—",
              tx: log.transactionHash,
            });
          }
        }
        setEvents(all.slice(-15).reverse());
      } catch (e) {
        console.error(e);
        setEvents([]);
      }
    }
    load();
  }, [client, chainId, address]);

  return (
    <div>
      <h3>Recent Market Events</h3>
      {events.length === 0 ? (
        <p style={{ color: "#888", marginTop: 8 }}>No events in the last ~10k blocks. Try a deposit or supply to generate activity.</p>
      ) : (
        <div className="table" style={{ marginTop: 12 }}>
          <div className="table-header"><span>Type</span><span>User</span><span>Amount</span><span>Tx</span></div>
          {events.map((e, i) => (
            <div className="table-row" key={i}>
              <span>{e.type}</span>
              <span>{typeof e.user === "string" ? `${e.user.slice(0, 6)}…${e.user.slice(-4)}` : "—"}</span>
              <span>{e.amount}</span>
              <span>
                <a href={`https://sepolia.etherscan.io/tx/${e.tx}`} target="_blank" rel="noreferrer" style={{ color: "#6366f1" }}>
                  {e.tx.slice(0, 10)}…
                </a>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
