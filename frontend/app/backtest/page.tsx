"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import EquityCurve from "@/components/charts/EquityCurve";
import Link from "next/link";
import { ArrowLeft, Play } from "lucide-react";

const STRATEGIES = [
  { id: "ensemble_signal", name: "AlphaAI Ensemble" },
  { id: "ma_crossover",    name: "MA Crossover (20/50)" },
  { id: "rsi_mean_revert", name: "RSI Mean Reversion" },
  { id: "macd_momentum",   name: "MACD Momentum" },
];

export default function BacktestPage() {
  const [ticker,    setTicker]    = useState("AAPL");
  const [strategy,  setStrategy]  = useState("ensemble_signal");
  const [startDate, setStartDate] = useState("2022-01-01");
  const [endDate,   setEndDate]   = useState("2024-12-31");
  const [capital,   setCapital]   = useState(100000);
  const [loading,   setLoading]   = useState(false);
  const [result,    setResult]    = useState<any>(null);

  const run = async () => {
    setLoading(true);
    try {
      const res = await api.backtest({ ticker, strategy, start_date: startDate, end_date: endDate, initial_capital: capital });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-gray-400 hover:text-foreground">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold">Backtester</h1>
      </div>

      {/* Config */}
      <div className="bg-surface-1 rounded-xl p-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: "Ticker", value: ticker, set: setTicker, type: "text" },
          { label: "Start",  value: startDate, set: setStartDate, type: "date" },
          { label: "End",    value: endDate,   set: setEndDate,   type: "date" },
          { label: "Capital ($)", value: capital, set: (v: string) => setCapital(Number(v)), type: "number" },
        ].map((f) => (
          <div key={f.label}>
            <label className="text-xs text-gray-400 mb-1 block">{f.label}</label>
            <input
              type={f.type}
              value={f.value}
              onChange={(e) => f.set(e.target.value)}
              className="w-full bg-surface-2 text-foreground text-sm rounded px-3 py-2 focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>
        ))}
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Strategy</label>
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            className="w-full bg-surface-2 text-foreground text-sm rounded px-3 py-2 focus:outline-none"
          >
            {STRATEGIES.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            onClick={run}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          >
            <Play size={14} />
            {loading ? "Running…" : "Run"}
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Total Return", value: `${result.metrics.total_return_pct}%`, color: result.metrics.total_return_pct >= 0 ? "text-up" : "text-down" },
              { label: "Sharpe",       value: result.metrics.sharpe_ratio, color: "text-foreground" },
              { label: "Max Drawdown", value: `${result.metrics.max_drawdown_pct}%`, color: "text-down" },
              { label: "Win Rate",     value: `${result.metrics.win_rate_pct}%`, color: "text-foreground" },
              { label: "Trades",       value: result.metrics.total_trades, color: "text-foreground" },
            ].map((m) => (
              <div key={m.label} className="bg-surface-1 rounded-xl p-4 text-center">
                <p className="text-xs text-gray-400">{m.label}</p>
                <p className={`text-xl font-bold mt-1 ${m.color}`}>{m.value}</p>
              </div>
            ))}
          </div>
          <div className="bg-surface-1 rounded-xl p-5">
            <EquityCurve data={result.equity_curve} />
          </div>
        </div>
      )}
    </div>
  );
}
