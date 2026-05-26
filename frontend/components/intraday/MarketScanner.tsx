"use client";

import { fmt } from "@/lib/utils";
import type { TradeSetup } from "./TradeSetupCard";

interface Props {
  trades: TradeSetup[];
  onSelect: (trade: TradeSetup) => void;
  selectedTicker?: string;
  loading: boolean;
}

export default function MarketScanner({ trades, onSelect, selectedTicker, loading }: Props) {
  if (loading) {
    return (
      <div className="bg-surface-1 rounded-xl border border-surface-2 p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-brand animate-pulse" />
          <span className="text-sm text-brand">Scanning market...</span>
          <span className="text-xs text-gray-500">Fetching 5-min candles for 24 tickers</span>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 bg-surface-2/40 rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!trades.length) {
    return (
      <div className="bg-surface-1 rounded-xl border border-surface-2 p-8 text-center">
        <div className="text-2xl mb-2">📊</div>
        <div className="text-sm text-gray-400">No high-probability setups found</div>
        <div className="text-xs text-gray-600 mt-1">Try lowering the confidence threshold or waiting for market open</div>
      </div>
    );
  }

  return (
    <div className="bg-surface-1 rounded-xl border border-surface-2 overflow-hidden">
      <div className="px-4 py-3 border-b border-surface-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          All Opportunities
          <span className="ml-2 text-xs bg-brand/20 text-brand px-2 py-0.5 rounded-full">
            {trades.length}
          </span>
        </h3>
        <span className="text-xs text-gray-500">Click row to size position</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-surface-2">
              {["Ticker", "Signal", "Conf.", "Strategy", "Entry", "Stop", "T2", "R:R", "RSI", "Vol×", "Risk"].map((h) => (
                <th key={h} className="text-left text-gray-500 font-medium px-3 py-2 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trades.map((t) => {
              const isLong = t.signal === "LONG";
              const cur = t.currency === "INR" ? "₹" : "$";
              const active = t.ticker === selectedTicker;
              return (
                <tr
                  key={t.ticker}
                  onClick={() => onSelect(t)}
                  className={`border-b border-surface-2/50 cursor-pointer transition-colors ${
                    active ? "bg-brand/10" : "hover:bg-surface-2/30"
                  }`}
                >
                  <td className="px-3 py-2.5 font-mono font-semibold text-foreground whitespace-nowrap">
                    {t.ticker}
                    <span className="ml-1 text-gray-600 font-normal text-[10px]">{t.exchange}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`font-bold ${isLong ? "text-up" : "text-down"}`}>
                      {t.signal}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <div className="w-12 h-1.5 bg-surface-2 rounded-full">
                        <div
                          className={`h-full rounded-full ${isLong ? "bg-up" : "bg-down"}`}
                          style={{ width: `${t.confidence}%` }}
                        />
                      </div>
                      <span className="font-mono">{t.confidence}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-gray-400 whitespace-nowrap">
                    {t.strategy}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-brand">
                    {cur}{fmt(t.entry)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-down">
                    {cur}{fmt(t.stop_loss)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-up">
                    {cur}{fmt(t.target_2)}
                  </td>
                  <td className="px-3 py-2.5 font-mono font-semibold text-foreground">
                    1:{fmt(t.rr_ratio)}
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    <span className={t.rsi > 70 ? "text-down" : t.rsi < 30 ? "text-up" : "text-foreground"}>
                      {fmt(t.rsi, 1)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    <span className={t.volume_ratio > 1.5 ? "text-up" : "text-gray-400"}>
                      {fmt(t.volume_ratio, 1)}x
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      t.risk_level === "LOW"
                        ? "bg-up/10 text-up"
                        : t.risk_level === "HIGH"
                        ? "bg-down/10 text-down"
                        : "bg-neutral/10 text-neutral"
                    }`}>
                      {t.risk_level}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
