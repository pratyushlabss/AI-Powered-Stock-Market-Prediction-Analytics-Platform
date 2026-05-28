"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import EquityCurve from "@/components/charts/EquityCurve";
import { RefreshCw, Play, TrendingUp, TrendingDown, Activity, Percent } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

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
  const [error,     setError]     = useState("");

  const run = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.backtest({ ticker, strategy, start_date: startDate, end_date: endDate, initial_capital: capital });
      setResult(res);
    } catch (e: any) {
      setError(e.message ?? "Backtest failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 min-h-full bg-dots">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <RefreshCw size={20} className="text-violet" />
          <span className="text-gradient-brand">Backtester</span>
        </h1>
        <p className="text-sm text-white/35 mt-0.5">Simulate strategies on historical data</p>
      </div>

      {/* Config */}
      <GlassCard>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: "Ticker",      value: ticker,     set: setTicker,    type: "text" },
            { label: "Start Date",  value: startDate,  set: setStartDate, type: "date" },
            { label: "End Date",    value: endDate,    set: setEndDate,   type: "date" },
            { label: "Capital ($)", value: capital,    set: (v: string) => setCapital(Number(v)), type: "number" },
          ].map((f) => (
            <div key={f.label}>
              <label className="text-xs text-white/40 mb-1.5 block">{f.label}</label>
              <input
                type={f.type}
                value={f.value}
                onChange={(e) => (f.set as any)(e.target.value)}
                className="w-full bg-surface-1/70 border border-white/[0.07] text-sm text-white rounded-xl px-3 py-2 focus:outline-none focus:border-brand/50 transition-all"
              />
            </div>
          ))}
          <div>
            <label className="text-xs text-white/40 mb-1.5 block">Strategy</label>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              className="w-full bg-surface-1/70 border border-white/[0.07] text-sm text-white rounded-xl px-3 py-2 focus:outline-none focus:border-brand/50 transition-all"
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
              className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50 shadow-glow-brand"
            >
              <Play size={14} />
              {loading ? "Running…" : "Run Backtest"}
            </button>
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-down">{error}</p>}
      </GlassCard>

      {/* Results */}
      {result && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Total Return", value: `${result.metrics.total_return_pct?.toFixed(2)}%`, pos: result.metrics.total_return_pct >= 0, icon: TrendingUp },
              { label: "Sharpe Ratio", value: result.metrics.sharpe_ratio?.toFixed(2),           pos: result.metrics.sharpe_ratio >= 1,     icon: Activity },
              { label: "Max Drawdown", value: `${result.metrics.max_drawdown_pct?.toFixed(2)}%`, pos: false,                                 icon: TrendingDown },
              { label: "Win Rate",     value: `${result.metrics.win_rate_pct?.toFixed(1)}%`,     pos: result.metrics.win_rate_pct >= 50,    icon: Percent },
              { label: "Total Trades", value: result.metrics.total_trades,                       pos: true,                                  icon: RefreshCw },
            ].map((m) => (
              <GlassCard key={m.label} className="text-center" padding="sm">
                <m.icon size={16} className={`mx-auto mb-1.5 ${m.pos ? "text-up" : "text-down"}`} />
                <p className="text-xs text-white/40">{m.label}</p>
                <p className={`text-xl font-bold mt-1 ${m.pos ? "text-up" : "text-down"}`}>{m.value}</p>
              </GlassCard>
            ))}
          </div>
          <GlassCard>
            <h3 className="text-sm font-semibold text-white/70 mb-4">Equity Curve</h3>
            <EquityCurve data={result.equity_curve} />
          </GlassCard>
        </div>
      )}

      {!result && !loading && (
        <GlassCard className="text-center py-16">
          <RefreshCw size={32} className="text-white/15 mx-auto mb-3" />
          <p className="text-sm text-white/35">Configure your strategy and run a backtest to see results.</p>
        </GlassCard>
      )}
    </div>
  );
}
