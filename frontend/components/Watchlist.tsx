"use client";

import { useState } from "react";
import useSWR from "swr";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { Plus, X, TrendingUp, TrendingDown } from "lucide-react";
import { cn, fmt, fmtPct } from "@/lib/utils";
import { useStockStore } from "@/store/stockStore";

const DEFAULT_WATCHLIST = ["AAPL", "MSFT", "NVDA", "RELIANCE.NS", "TCS.NS"];

export default function Watchlist() {
  const router = useRouter();
  const { watchlist, addToWatchlist, removeFromWatchlist } = useStockStore();
  const tickers = watchlist.length > 0 ? watchlist : DEFAULT_WATCHLIST;
  const [adding, setAdding] = useState(false);
  const [input, setInput]   = useState("");

  const { data: quotes } = useSWR(
    ["watchlist", tickers.join(",")],
    () => api.getWatchlistQuotes(tickers),
    { refreshInterval: 15_000 }
  );

  const handleAdd = () => {
    if (input.trim()) {
      addToWatchlist(input.trim().toUpperCase());
      setInput("");
      setAdding(false);
    }
  };

  return (
    <div className="bg-surface-1 rounded-xl">
      <div className="flex items-center justify-between p-4 border-b border-surface-2">
        <h2 className="text-sm font-semibold text-foreground">Watchlist</h2>
        <button
          onClick={() => setAdding(!adding)}
          className="text-gray-400 hover:text-foreground transition-colors"
        >
          <Plus size={18} />
        </button>
      </div>

      {adding && (
        <div className="flex gap-2 p-3 border-b border-surface-2">
          <input
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            placeholder="Add ticker…"
            className="flex-1 bg-surface-2 text-foreground text-sm rounded px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand"
          />
          <button onClick={handleAdd} className="text-xs bg-brand text-white px-3 rounded">Add</button>
        </div>
      )}

      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-gray-500 border-b border-surface-2">
            <th className="text-left px-4 py-2 font-medium">Symbol</th>
            <th className="text-right px-4 py-2 font-medium">Price</th>
            <th className="text-right px-4 py-2 font-medium">Change</th>
            <th className="text-right px-4 py-2 font-medium">Volume</th>
            <th className="px-2" />
          </tr>
        </thead>
        <tbody>
          {tickers.map((ticker) => {
            const q = (quotes as any[])?.find((q: any) => q.ticker === ticker);
            const isPos = (q?.change_pct ?? 0) >= 0;
            return (
              <tr
                key={ticker}
                onClick={() => router.push(`/dashboard/${ticker}`)}
                className="border-b border-surface-2 last:border-0 hover:bg-surface-2 cursor-pointer transition-colors"
              >
                <td className="px-4 py-3 font-medium text-foreground">{ticker}</td>
                <td className="px-4 py-3 text-right font-mono text-foreground">
                  {q?.price != null ? fmt(q.price) : "—"}
                </td>
                <td className={cn("px-4 py-3 text-right font-medium flex items-center justify-end gap-1", isPos ? "text-up" : "text-down")}>
                  {isPos ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {q?.change_pct != null ? fmtPct(q.change_pct) : "—"}
                </td>
                <td className="px-4 py-3 text-right text-gray-400">
                  {q?.volume != null ? (q.volume / 1e6).toFixed(1) + "M" : "—"}
                </td>
                <td className="px-2 py-3">
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFromWatchlist(ticker); }}
                    className="text-gray-600 hover:text-down transition-colors"
                  >
                    <X size={14} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
