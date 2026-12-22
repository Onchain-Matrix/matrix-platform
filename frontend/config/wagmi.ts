import { createConfig, http } from "wagmi";
import { getDefaultConfig } from "connectkit";
import { mainnet, bsc, base } from "wagmi/chains";
import { robinhood } from "./chains";

export const config = createConfig(
  getDefaultConfig({
    chains: [mainnet, bsc, base, robinhood],
    transports: {
      [mainnet.id]: http(),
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
