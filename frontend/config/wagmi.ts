import { createConfig, http } from "wagmi";
import { getDefaultConfig } from "connectkit";
import { mainnet, bsc, base, sepolia } from "wagmi/chains";
import { robinhood } from "./chains";

export const config = createConfig(
  getDefaultConfig({
    chains: [mainnet, sepolia, bsc, base, robinhood],
    transports: {
      [mainnet.id]: http(),
      [sepolia.id]: http("https://eth-sepolia.g.alchemy.com/v2/alch_IF1g1QvMfhrsp-UBgZvEG"),
      [bsc.id]: http(),
      [base.id]: http(),
      [robinhood.id]: http("https://rpc.mainnet.chain.robinhood.com"),
    },
    walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "demo",
    appName: "Onchain Matrix",
    appDescription: "Hybrid credit platform for Onchain Matrix",
    appUrl: "https://onchainmatrix.com",
    enableAaveAccount: false,
  })
);
