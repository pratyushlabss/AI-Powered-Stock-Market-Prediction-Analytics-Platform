import { create } from "zustand";
import { persist } from "zustand/middleware";

interface StockState {
  quotes:      Record<string, any>;
  candles:     Record<string, any[]>;
  predictions: Record<string, any>;
  watchlist:   string[];

  setQuote:      (ticker: string, quote: any)      => void;
  setCandles:    (ticker: string, candles: any[])  => void;
  setPrediction: (ticker: string, pred: any)       => void;
  addToWatchlist:      (ticker: string) => void;
  removeFromWatchlist: (ticker: string) => void;
}

export const useStockStore = create<StockState>()(
  persist(
    (set) => ({
      quotes:      {},
      candles:     {},
      predictions: {},
      watchlist:   ["AAPL", "MSFT", "NVDA", "RELIANCE.NS", "TCS.NS"],

      setQuote:      (ticker, quote)   => set((s) => ({ quotes:      { ...s.quotes,      [ticker]: quote } })),
      setCandles:    (ticker, candles) => set((s) => ({ candles:     { ...s.candles,     [ticker]: candles } })),
      setPrediction: (ticker, pred)    => set((s) => ({ predictions: { ...s.predictions, [ticker]: pred } })),

      addToWatchlist:      (ticker) => set((s) => ({ watchlist: s.watchlist.includes(ticker) ? s.watchlist : [...s.watchlist, ticker] })),
      removeFromWatchlist: (ticker) => set((s) => ({ watchlist: s.watchlist.filter((t) => t !== ticker) })),
    }),
    { name: "alphaai-stock-store", partialize: (s) => ({ watchlist: s.watchlist }) }
  )
);
