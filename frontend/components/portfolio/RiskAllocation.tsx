"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { usePortfolioStore } from "@/store/portfolioStore";
import { fmt } from "@/lib/utils";

export default function RiskAllocation() {
  const { holdings, riskMetrics, setRiskMetrics } = usePortfolioStore();
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    if (!holdings.length) return;
    setLoading(true);
    try {
      const r = await api.portfolioRisk(holdings);
      setRiskMetrics(r);
    } finally {
      setLoading(false);
    }
  };

  const r = riskMetrics;

  return (
    <div className="bg-surface-1 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Portfolio Risk</h2>
        <button
          onClick={analyze}
          disabled={loading || !holdings.length}
          className="text-xs bg-surface-2 hover:bg-surface-2/80 text-gray-300 px-3 py-1.5 rounded-lg disabled:opacity-50"
        >
          {loading ? "Computing…" : "Compute"}
        </button>
      </div>

      {r ? (
        <div className="space-y-2">
          {[
            { label: "Sharpe Ratio",    value: fmt(r.sharpe_ratio) },
            { label: "VaR 95% (1d)",    value: `${fmt(r.var_95_pct)}%`,  color: "text-down" },
            { label: "VaR 99% (1d)",    value: `${fmt(r.var_99_pct)}%`,  color: "text-down" },
            { label: "CVaR 95%",        value: `${fmt(r.cvar_95_pct)}%`, color: "text-down" },
            { label: "Max Drawdown",    value: `${fmt(r.max_drawdown_pct)}%`, color: "text-down" },
            { label: "Daily Vol",       value: `${fmt(r.daily_vol_pct)}%` },
            { label: "Annualized Vol",  value: `${fmt(r.annualized_vol_pct)}%` },
          ].map((row) => (
            <div key={row.label} className="flex justify-between py-1.5 border-b border-surface-2 last:border-0">
              <span className="text-xs text-gray-400">{row.label}</span>
              <span className={`text-sm font-mono ${row.color ?? "text-foreground"}`}>{row.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-400 text-center py-8">Add holdings and click Compute.</p>
      )}
    </div>
  );
}
