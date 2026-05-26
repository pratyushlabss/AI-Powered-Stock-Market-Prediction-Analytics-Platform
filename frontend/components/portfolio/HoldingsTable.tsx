"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { usePortfolioStore } from "@/store/portfolioStore";
import { Plus } from "lucide-react";
import { cn, fmt, fmtPct } from "@/lib/utils";

export default function HoldingsTable() {
  const { holdings, addHolding, setAnalysis } = usePortfolioStore();
  const [loading, setLoading]   = useState(false);
  const [newHolding, setNew]    = useState({ ticker: "", quantity: "", avg_cost: "" });

  const analyze = async () => {
    if (!holdings.length) return;
    setLoading(true);
    try {
      const result = await api.analyzePortfolio(holdings);
      setAnalysis(result);
    } finally {
      setLoading(false);
    }
  };

  const add = () => {
    if (!newHolding.ticker || !newHolding.quantity || !newHolding.avg_cost) return;
    addHolding({
      ticker: newHolding.ticker.toUpperCase(),
      quantity: Number(newHolding.quantity),
      avg_cost: Number(newHolding.avg_cost),
    });
    setNew({ ticker: "", quantity: "", avg_cost: "" });
  };

  return (
    <div className="bg-surface-1 rounded-xl">
      <div className="flex items-center justify-between p-4 border-b border-surface-2">
        <h2 className="text-sm font-semibold">Holdings</h2>
        <button
          onClick={analyze}
          disabled={loading || !holdings.length}
          className="text-xs bg-brand hover:bg-brand-dark text-white px-3 py-1.5 rounded-lg disabled:opacity-50"
        >
          {loading ? "Analyzing…" : "Analyze Portfolio"}
        </button>
      </div>

      {/* Add row */}
      <div className="flex gap-2 p-3 border-b border-surface-2">
        {[
          { placeholder: "Ticker",    key: "ticker",   type: "text" },
          { placeholder: "Quantity",  key: "quantity",  type: "number" },
          { placeholder: "Avg Cost",  key: "avg_cost",  type: "number" },
        ].map((f) => (
          <input
            key={f.key}
            type={f.type}
            placeholder={f.placeholder}
            value={(newHolding as any)[f.key]}
            onChange={(e) => setNew({ ...newHolding, [f.key]: e.target.value })}
            className="flex-1 bg-surface-2 text-foreground text-sm rounded px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand"
          />
        ))}
        <button onClick={add} className="text-brand hover:text-brand-dark">
          <Plus size={18} />
        </button>
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-gray-500 border-b border-surface-2">
            {["Ticker", "Qty", "Avg Cost", "Current", "Value", "P&L", "%", "Weight"].map((h) => (
              <th key={h} className="px-4 py-2 text-right first:text-left font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {holdings.map((h, i) => (
            <tr key={i} className="border-b border-surface-2 last:border-0 hover:bg-surface-2">
              <td className="px-4 py-3 font-medium text-foreground">{h.ticker}</td>
              <td className="px-4 py-3 text-right text-gray-400">{h.quantity}</td>
              <td className="px-4 py-3 text-right font-mono text-gray-400">{fmt(h.avg_cost)}</td>
              <td className="px-4 py-3 text-right font-mono text-foreground">{fmt((h as any).current_price)}</td>
              <td className="px-4 py-3 text-right font-mono text-foreground">{(h as any).value ? `$${fmt((h as any).value)}` : "—"}</td>
              <td className={cn("px-4 py-3 text-right font-mono", ((h as any).pnl ?? 0) >= 0 ? "text-up" : "text-down")}>
                {(h as any).pnl != null ? `$${fmt((h as any).pnl)}` : "—"}
              </td>
              <td className={cn("px-4 py-3 text-right font-medium", ((h as any).pnl_pct ?? 0) >= 0 ? "text-up" : "text-down")}>
                {(h as any).pnl_pct != null ? fmtPct((h as any).pnl_pct) : "—"}
              </td>
              <td className="px-4 py-3 text-right text-gray-400">
                {(h as any).weight != null ? `${fmt((h as any).weight)}%` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
