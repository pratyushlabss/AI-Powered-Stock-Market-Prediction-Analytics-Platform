"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import MarketStatusBar from "@/components/intraday/MarketStatusBar";
import TradeSetupCard, { TradeSetup } from "@/components/intraday/TradeSetupCard";
import RiskCalculator from "@/components/intraday/RiskCalculator";
import HourlyTimeline from "@/components/intraday/HourlyTimeline";
import MarketScanner from "@/components/intraday/MarketScanner";

type MarketFilter = "both" | "india" | "usa";
type SignalFilter = "ALL" | "LONG" | "SHORT";
type ViewMode    = "cards" | "table";

export default function IntradayPage() {
  const [trades,       setTrades]       = useState<TradeSetup[]>([]);
  const [loading,      setLoading]      = useState(false);
  const [lastScanned,  setLastScanned]  = useState<Date | null>(null);
  const [market,       setMarket]       = useState<MarketFilter>("both");
  const [signalFilter, setSignalFilter] = useState<SignalFilter>("ALL");
  const [minConf,      setMinConf]      = useState(45);
  const [viewMode,     setViewMode]     = useState<ViewMode>("cards");
  const [selectedTrade, setSelectedTrade] = useState<TradeSetup | null>(null);
  const [autoRefresh,  setAutoRefresh]  = useState(false);

  const scan = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.intradayScan(
        market,
        minConf,
        signalFilter !== "ALL" ? signalFilter : undefined,
      ) as { opportunities: TradeSetup[] };
      setTrades(res.opportunities);
      setLastScanned(new Date());
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, [market, minConf, signalFilter]);

  // Initial scan
  useEffect(() => { scan(); }, []);

  // Auto-refresh every 5 minutes when enabled
  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(scan, 5 * 60 * 1_000);
    return () => clearInterval(t);
  }, [autoRefresh, scan]);

  const handleSelect = (trade: TradeSetup) => {
    setSelectedTrade((prev) => (prev?.ticker === trade.ticker ? null : trade));
  };

  return (
    <div className="min-h-screen bg-background p-6 space-y-5">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="text-gray-500 hover:text-foreground text-sm transition-colors"
          >
            ← Dashboard
          </Link>
          <div className="w-px h-4 bg-surface-2" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Intraday Trading</h1>
            <p className="text-xs text-gray-500">
              AI-powered hourly signals — India &amp; USA · Entry → Exit in 1 hour
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {lastScanned && (
            <span className="text-xs text-gray-600">
              Last scan: {lastScanned.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={() => setAutoRefresh((a) => !a)}
            className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
              autoRefresh
                ? "border-brand text-brand bg-brand/10"
                : "border-surface-2 text-gray-400"
            }`}
          >
            {autoRefresh ? "Auto ON" : "Auto OFF"}
          </button>
          <button
            onClick={scan}
            disabled={loading}
            className="bg-brand hover:bg-brand-dark disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-3 h-3 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Scanning...
              </>
            ) : (
              "Rescan Market"
            )}
          </button>
        </div>
      </div>

      {/* ── Market Status Bar ──────────────────────────────────────────────── */}
      <MarketStatusBar />

      {/* ── Filter Bar ────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Market */}
        <div className="flex bg-surface-1 rounded-lg p-0.5 border border-surface-2">
          {(["both", "india", "usa"] as MarketFilter[]).map((m) => (
            <button
              key={m}
              onClick={() => setMarket(m)}
              className={`text-xs px-3 py-1.5 rounded-md transition-colors capitalize ${
                market === m ? "bg-brand text-white" : "text-gray-400 hover:text-foreground"
              }`}
            >
              {m === "india" ? "🇮🇳 India" : m === "usa" ? "🇺🇸 USA" : "🌐 All"}
            </button>
          ))}
        </div>

        {/* Signal */}
        <div className="flex bg-surface-1 rounded-lg p-0.5 border border-surface-2">
          {(["ALL", "LONG", "SHORT"] as SignalFilter[]).map((s) => (
            <button
              key={s}
              onClick={() => setSignalFilter(s)}
              className={`text-xs px-3 py-1.5 rounded-md transition-colors ${
                signalFilter === s
                  ? s === "LONG"
                    ? "bg-up text-white"
                    : s === "SHORT"
                    ? "bg-down text-white"
                    : "bg-brand text-white"
                  : "text-gray-400 hover:text-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Min confidence */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Min conf:</span>
          <select
            value={minConf}
            onChange={(e) => setMinConf(Number(e.target.value))}
            className="bg-surface-1 border border-surface-2 text-xs text-foreground rounded-lg px-2 py-1.5 focus:outline-none focus:border-brand"
          >
            {[30, 45, 55, 65, 75].map((v) => (
              <option key={v} value={v}>{v}%+</option>
            ))}
          </select>
        </div>

        {/* View toggle */}
        <div className="ml-auto flex bg-surface-1 rounded-lg p-0.5 border border-surface-2">
          <button
            onClick={() => setViewMode("cards")}
            className={`text-xs px-3 py-1.5 rounded-md transition-colors ${
              viewMode === "cards" ? "bg-brand text-white" : "text-gray-400"
            }`}
          >
            Cards
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`text-xs px-3 py-1.5 rounded-md transition-colors ${
              viewMode === "table" ? "bg-brand text-white" : "text-gray-400"
            }`}
          >
            Table
          </button>
        </div>
      </div>

      {/* ── Main content ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-12 gap-5">

        {/* Left: opportunities */}
        <div className="col-span-12 lg:col-span-8 space-y-5">

          {viewMode === "cards" ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Top Opportunities
                  {trades.length > 0 && (
                    <span className="ml-2 text-xs bg-brand/20 text-brand px-2 py-0.5 rounded-full">
                      {trades.length}
                    </span>
                  )}
                </h2>
                {loading && (
                  <span className="text-xs text-brand animate-pulse">Scanning 24 tickers...</span>
                )}
              </div>

              {loading && trades.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="bg-surface-1 rounded-xl border border-surface-2 h-64 animate-pulse" />
                  ))}
                </div>
              ) : trades.length === 0 ? (
                <div className="bg-surface-1 rounded-xl border border-surface-2 p-12 text-center">
                  <div className="text-4xl mb-3">🔍</div>
                  <div className="text-sm text-gray-400 font-medium">No setups found</div>
                  <div className="text-xs text-gray-600 mt-1">
                    Try lowering confidence threshold or click Rescan
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {trades.map((t) => (
                    <TradeSetupCard
                      key={t.ticker}
                      trade={t}
                      onSelect={handleSelect}
                      selected={selectedTrade?.ticker === t.ticker}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <MarketScanner
              trades={trades}
              onSelect={handleSelect}
              selectedTicker={selectedTrade?.ticker}
              loading={loading}
            />
          )}
        </div>

        {/* Right: Risk calculator + Hourly timeline */}
        <div className="col-span-12 lg:col-span-4 space-y-5">
          <RiskCalculator selectedTrade={selectedTrade} />
          <HourlyTimeline market={market === "both" ? "both" : market} />

          {/* Quick stats */}
          {trades.length > 0 && !loading && (
            <div className="bg-surface-1 rounded-xl border border-surface-2 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Scan Summary</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <StatBox
                  label="Long signals"
                  value={trades.filter((t) => t.signal === "LONG").length}
                  color="text-up"
                />
                <StatBox
                  label="Short signals"
                  value={trades.filter((t) => t.signal === "SHORT").length}
                  color="text-down"
                />
                <StatBox
                  label="India setups"
                  value={trades.filter((t) => t.country === "India").length}
                  color="text-foreground"
                />
                <StatBox
                  label="USA setups"
                  value={trades.filter((t) => t.country === "USA").length}
                  color="text-foreground"
                />
                <StatBox
                  label="Avg confidence"
                  value={`${Math.round(trades.reduce((a, t) => a + t.confidence, 0) / trades.length)}%`}
                  color="text-brand"
                />
                <StatBox
                  label="Avg R:R"
                  value={`1:${(trades.reduce((a, t) => a + t.rr_ratio, 0) / trades.length).toFixed(1)}`}
                  color="text-neutral"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="bg-surface-2/40 rounded-lg p-2.5">
      <div className="text-gray-500 text-[11px] mb-0.5">{label}</div>
      <div className={`font-mono font-bold text-sm ${color}`}>{value}</div>
    </div>
  );
}
