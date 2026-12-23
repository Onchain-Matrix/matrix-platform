"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { supportedChains } from "../config/chains";

type ChainPreferenceContextType = {
  preferredChainId: number;
  setPreferredChainId: (id: number) => void;
};

const ChainPreferenceContext = createContext<ChainPreferenceContextType | undefined>(undefined);

export function ChainPreferenceProvider({ children }: { children: ReactNode }) {
  const [preferredChainId, setPreferredChainId] = useState<number>(supportedChains[0].id);

  return (
    <ChainPreferenceContext.Provider value={{ preferredChainId, setPreferredChainId }}>
      {children}
    </ChainPreferenceContext.Provider>
  );
}

export function useChainPreference() {
  const ctx = useContext(ChainPreferenceContext);
  if (!ctx) throw new Error("useChainPreference must be used inside ChainPreferenceProvider");
  return ctx;
}
