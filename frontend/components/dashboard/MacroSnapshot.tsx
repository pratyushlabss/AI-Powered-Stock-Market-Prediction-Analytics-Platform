"use client";

import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";

interface MacroRow { name: string; ticker: string; price: number; change: number; change_5d: number }

const ICONS: Record<string, string> = {
  "S&P 500": "📈", "Nasdaq": "💻", "Nifty 50": "🇮🇳",
  "VIX":     "⚡", "10Y Yield": "🏦", "Gold": "🥇",
  "Oil (WTI)":"🛢️", "DXY (USD)": "💵", "BTC-USD": "₿",
};

export default function MacroSnapshot() {
  const [data, setData] = useState<MacroRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/macro-snapshot")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="glass-card rounded-2xl p-5 h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white/70">Macro Snapshot</h3>
        <p className="text-xs text-white/30 mt-0.5">Indices, commodities, crypto</p>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto">
        {loading
          ? Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="skeleton h-10 rounded-xl" />
            ))
          : data.map((row, i) => (
              <div
                key={row.ticker}
                className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/[0.03] transition-colors border border-transparent hover:border-white/[0.05]"
              >
                <span className="text-base w-7 flex-shrink-0 leading-none">{ICONS[row.name] ?? "📊"}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-white/80 truncate">{row.name}</div>
                  <div className="text-[10px] text-white/25 font-mono">{row.ticker}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold font-mono text-white/80">
                    {row.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </div>
                  <div className={`flex items-center justify-end gap-0.5 text-[10px] font-semibold ${
                    row.change >= 0 ? "text-up" : "text-down"
                  }`}>
                    {row.change >= 0 ? <TrendingUp size={9} /> : <TrendingDown size={9} />}
                    {Math.abs(row.change).toFixed(2)}%
                  </div>
                </div>
              </div>
            ))}
      </div>

      {!loading && data.length > 0 && (
        <div className="mt-3 pt-3 border-t border-white/[0.05] grid grid-cols-2 gap-2">
          <div className="text-center">
            <div className="text-[10px] text-white/30 mb-1">Risk-On</div>
            <div className={`text-xs font-bold ${
              (data.find(d => d.ticker === "^GSPC")?.change ?? 0) > 0 ? "text-up" : "text-down"
            }`}>
              {(data.find(d => d.ticker === "^GSPC")?.change ?? 0) > 0 ? "Positive" : "Negative"}
            </div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-white/30 mb-1">Fear (VIX)</div>
            <div className={`text-xs font-bold ${
              (data.find(d => d.ticker === "^VIX")?.price ?? 20) > 25 ? "text-down" : (data.find(d => d.ticker === "^VIX")?.price ?? 20) > 18 ? "text-amber" : "text-up"
            }`}>
              {data.find(d => d.ticker === "^VIX")?.price?.toFixed(1) ?? "—"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
