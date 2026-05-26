import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Holding {
  ticker:   string;
  quantity: number;
  avg_cost: number;
}

interface PortfolioState {
  holdings:    Holding[];
  analysis:    any | null;
  riskMetrics: any | null;

  addHolding:     (h: Holding) => void;
  removeHolding:  (ticker: string) => void;
  setAnalysis:    (a: any) => void;
  setRiskMetrics: (r: any) => void;
}

export const usePortfolioStore = create<PortfolioState>()(
  persist(
    (set) => ({
      holdings:    [],
      analysis:    null,
      riskMetrics: null,

      addHolding:     (h) => set((s) => ({ holdings: [...s.holdings, h] })),
      removeHolding:  (ticker) => set((s) => ({ holdings: s.holdings.filter((h) => h.ticker !== ticker) })),
      setAnalysis:    (a) => set({ analysis: a }),
      setRiskMetrics: (r) => set({ riskMetrics: r }),
    }),
    { name: "alphaai-portfolio-store", partialize: (s) => ({ holdings: s.holdings }) }
  )
);
