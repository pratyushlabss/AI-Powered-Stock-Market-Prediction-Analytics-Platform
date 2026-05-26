"use client";

import { fmt } from "@/lib/utils";

interface Props { ticker: string }

const MOCK_RISK = {
  beta: 1.23,
  sharpe_ratio: 1.45,
  var_95_pct: -2.1,
  var_99_pct: -3.8,
  max_drawdown_pct: -18.4,
  daily_vol_pct: 1.8,
  annualized_vol_pct: 28.6,
};

export default function RiskPanel({ ticker }: Props) {
  const r = MOCK_RISK;

  return (
    <div className="bg-surface-1 rounded-xl p-5 space-y-4">
      <h3 className="text-sm font-medium text-gray-400">Risk Metrics</h3>
      <div className="space-y-2">
        {[
          { label: "Beta",           value: fmt(r.beta),                  hint: "vs S&P 500" },
          { label: "Sharpe Ratio",   value: fmt(r.sharpe_ratio),          hint: "annualized" },
          { label: "VaR 95% (1d)",   value: `${fmt(r.var_95_pct)}%`,     hint: "expected loss" },
          { label: "VaR 99% (1d)",   value: `${fmt(r.var_99_pct)}%`,     hint: "tail risk" },
          { label: "Max Drawdown",   value: `${fmt(r.max_drawdown_pct)}%`, hint: "52-week" },
          { label: "Daily Vol",      value: `${fmt(r.daily_vol_pct)}%`,   hint: "" },
          { label: "Annual Vol",     value: `${fmt(r.annualized_vol_pct)}%`, hint: "" },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between py-1.5 border-b border-surface-2 last:border-0">
            <div>
              <p className="text-xs text-gray-400">{row.label}</p>
              {row.hint && <p className="text-xs text-gray-600">{row.hint}</p>}
            </div>
            <p className="text-sm font-mono text-foreground">{row.value}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-600">
        Connect a portfolio to compute live risk metrics.
      </p>
    </div>
  );
}
