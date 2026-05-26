"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { fmt } from "@/lib/utils";
import type { TradeSetup } from "./TradeSetupCard";

interface SizeResult {
  shares: number;
  position_value: number;
  risk_amount: number;
  risk_per_share: number;
  risk_pct: number;
  position_pct: number;
  kelly_pct: number;
}

interface Props {
  selectedTrade: TradeSetup | null;
}

export default function RiskCalculator({ selectedTrade }: Props) {
  const [capital, setCapital]   = useState(100_000);
  const [riskPct, setRiskPct]   = useState(1.0);
  const [result, setResult]     = useState<SizeResult | null>(null);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (!selectedTrade) { setResult(null); return; }
    const run = async () => {
      setLoading(true);
      try {
        const res = await api.intradayPositionSize(
          capital, riskPct, selectedTrade.entry, selectedTrade.stop_loss
        ) as SizeResult;
        setResult(res);
      } catch {}
      setLoading(false);
    };
    run();
  }, [selectedTrade, capital, riskPct]);

  const cur = selectedTrade?.currency === "INR" ? "₹" : "$";
  const isLong = selectedTrade?.signal === "LONG";

  return (
    <div className="bg-surface-1 rounded-xl border border-surface-2 p-5 space-y-4">
      <h3 className="text-sm font-semibold text-foreground">Risk Calculator</h3>

      {/* Inputs */}
      <div className="space-y-3">
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Capital ({cur})</label>
          <input
            type="number"
            value={capital}
            onChange={(e) => setCapital(Number(e.target.value))}
            className="w-full bg-surface-2 text-foreground text-sm font-mono rounded-lg px-3 py-2 border border-surface-2 focus:border-brand focus:outline-none"
          />
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 flex justify-between">
            <span>Risk per Trade</span>
            <span className="text-neutral font-mono">
              {riskPct}% = {cur}{(capital * riskPct / 100).toFixed(0)}
            </span>
          </label>
          <input
            type="range"
            min="0.25" max="3" step="0.25"
            value={riskPct}
            onChange={(e) => setRiskPct(Number(e.target.value))}
            className="w-full accent-brand"
          />
          <div className="flex justify-between text-xs text-gray-600 mt-0.5">
            <span>0.25%</span><span>1%</span><span>2%</span><span>3%</span>
          </div>
        </div>
      </div>

      {/* Selected trade summary */}
      {selectedTrade ? (
        <div className="bg-surface-2/60 rounded-lg p-3 space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-gray-400">Ticker</span>
            <span className={`font-mono font-bold ${isLong ? "text-up" : "text-down"}`}>
              {selectedTrade.signal} {selectedTrade.ticker}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Entry</span>
            <span className="font-mono">{cur}{fmt(selectedTrade.entry)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Stop Loss</span>
            <span className="font-mono text-down">{cur}{fmt(selectedTrade.stop_loss)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Target (T2)</span>
            <span className="font-mono text-up">{cur}{fmt(selectedTrade.target_2)}</span>
          </div>
        </div>
      ) : (
        <div className="bg-surface-2/40 rounded-lg p-4 text-center text-xs text-gray-500 border border-dashed border-surface-2">
          Click "Size Position" on any trade card
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="text-xs text-brand animate-pulse text-center">Calculating...</div>
      ) : result ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Shares",     value: result.shares.toLocaleString(),              bold: true },
              { label: "Position",   value: `${cur}${result.position_value.toLocaleString()}` },
              { label: "Risk Amount", value: `${cur}${result.risk_amount.toLocaleString()}`, cls: "text-down" },
              { label: "Risk/Share", value: `${cur}${fmt(result.risk_per_share)}` },
            ].map((item) => (
              <div key={item.label} className="bg-surface-2/60 rounded-lg p-2.5">
                <div className="text-xs text-gray-400 mb-0.5">{item.label}</div>
                <div className={`text-sm font-mono ${item.cls ?? "text-foreground"} ${item.bold ? "font-bold" : ""}`}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Position % bar */}
          <div className="bg-surface-2/40 rounded-lg p-3">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-gray-400">Portfolio allocation</span>
              <span className="font-mono text-neutral">{result.position_pct}%</span>
            </div>
            <div className="h-2 bg-surface-2 rounded-full">
              <div
                className={`h-full rounded-full ${
                  result.position_pct > 25 ? "bg-down" : result.position_pct > 15 ? "bg-neutral" : "bg-up"
                }`}
                style={{ width: `${Math.min(100, result.position_pct)}%` }}
              />
            </div>
            <div className="text-xs text-gray-500 mt-1.5">
              Kelly recommendation: {result.kelly_pct}% of capital
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
