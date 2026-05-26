"use client";

import { useState } from "react";
import { fmt, fmtPct } from "@/lib/utils";

export interface TradeSetup {
  ticker: string;
  signal: "LONG" | "SHORT" | "NEUTRAL";
  confidence: number;
  strategy: string;
  entry: number;
  stop_loss: number;
  target_1: number;
  target_2: number;
  rr_ratio: number;
  current_price: number;
  vwap: number;
  vwap_signal: "ABOVE" | "BELOW";
  rsi: number;
  volume_ratio: number;
  atr_pct: number;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  reasons: string[];
  exchange: string;
  country: string;
  currency: string;
  orb?: { orb_high?: number; orb_low?: number; breakout?: string };
  gap?: { gap_pct?: number; gap_type?: string };
}

interface Props {
  trade: TradeSetup;
  onSelect: (trade: TradeSetup) => void;
  selected: boolean;
}

const STRATEGY_LABELS: Record<string, string> = {
  ORB:         "Opening Range",
  GAP_AND_GO:  "Gap & Go",
  EMA_CROSS:   "EMA Cross",
  VWAP_BOUNCE: "VWAP Bounce",
  TECHNICAL:   "Technical",
};

const RISK_COLORS: Record<string, string> = {
  LOW:    "text-up bg-up/10",
  MEDIUM: "text-neutral bg-neutral/10",
  HIGH:   "text-down bg-down/10",
};

export default function TradeSetupCard({ trade, onSelect, selected }: Props) {
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const isLong    = trade.signal === "LONG";
  const sigColor  = isLong ? "text-up bg-up/15" : "text-down bg-down/15";
  const risk      = Math.abs(trade.entry - trade.stop_loss);
  const reward2   = Math.abs(trade.target_2 - trade.entry);
  const BASE      = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  const cur       = trade.currency === "INR" ? "₹" : "$";

  async function runAiAnalysis() {
    if (aiText) { setAnalysisOpen((o) => !o); return; }
    setAiLoading(true);
    setAnalysisOpen(true);
    setAiText("");
    try {
      const res = await fetch(`${BASE}/api/intraday/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticker: trade.ticker,
          signal: trade.signal,
          entry: trade.entry,
          stop_loss: trade.stop_loss,
          target: trade.target_2,
          rr_ratio: trade.rr_ratio,
          strategy: trade.strategy,
          reasons: trade.reasons,
          currency: trade.currency,
        }),
      });
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value);
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (line.startsWith("data: ")) setAiText((t) => t + line.slice(6));
        }
      }
    } catch { setAiText("Analysis unavailable."); }
    setAiLoading(false);
  }

  return (
    <div
      className={`bg-surface-1 rounded-xl border transition-all ${
        selected
          ? "border-brand shadow-lg shadow-brand/10"
          : "border-surface-2 hover:border-surface-2/80"
      }`}
    >
      {/* Header */}
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${sigColor}`}>
              {trade.signal}
            </span>
            <span className="text-base font-bold text-foreground font-mono">
              {trade.ticker}
            </span>
            <span className="text-xs text-gray-400">{trade.exchange}</span>
          </div>
          <div className="text-right">
            <div className="text-sm font-bold text-foreground">
              {trade.confidence}%
            </div>
            <div className="w-20 h-1.5 bg-surface-2 rounded-full mt-1">
              <div
                className={`h-full rounded-full ${isLong ? "bg-up" : "bg-down"}`}
                style={{ width: `${trade.confidence}%` }}
              />
            </div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="text-xs bg-surface-2 text-gray-300 px-2 py-0.5 rounded-full">
            {STRATEGY_LABELS[trade.strategy] ?? trade.strategy}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${RISK_COLORS[trade.risk_level]}`}>
            {trade.risk_level} RISK
          </span>
          <span className="text-xs text-gray-500 px-2 py-0.5">
            ATR {trade.atr_pct}%
          </span>
        </div>
      </div>

      {/* Price levels */}
      <div className="mx-4 border border-surface-2 rounded-lg overflow-hidden mb-3">
        <div className="grid grid-cols-4 text-xs">
          {[
            { label: "Entry",   value: trade.entry,    cls: "text-brand font-bold" },
            { label: "Stop",    value: trade.stop_loss, cls: "text-down" },
            { label: "T1",      value: trade.target_1,  cls: "text-up/80" },
            { label: "T2",      value: trade.target_2,  cls: "text-up font-bold" },
          ].map((cell, i) => (
            <div
              key={cell.label}
              className={`p-2 text-center ${i < 3 ? "border-r border-surface-2" : ""}`}
            >
              <div className="text-gray-500 mb-0.5">{cell.label}</div>
              <div className={`font-mono ${cell.cls}`}>
                {cur}{fmt(cell.value)}
              </div>
            </div>
          ))}
        </div>
        <div className="bg-surface-2/40 px-3 py-1.5 flex justify-between text-xs">
          <span className="text-gray-400">
            Risk: {cur}{fmt(risk)} · Reward: {cur}{fmt(reward2)}
          </span>
          <span className="font-semibold text-foreground">R:R 1:{fmt(trade.rr_ratio)}</span>
        </div>
      </div>

      {/* Indicator row */}
      <div className="mx-4 mb-3 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-surface-2/60 rounded p-2 text-center">
          <div className="text-gray-500">VWAP</div>
          <div className={`font-mono font-semibold ${trade.vwap_signal === "ABOVE" ? "text-up" : "text-down"}`}>
            {trade.vwap_signal}
          </div>
        </div>
        <div className="bg-surface-2/60 rounded p-2 text-center">
          <div className="text-gray-500">RSI</div>
          <div className={`font-mono font-semibold ${
            trade.rsi > 70 ? "text-down" : trade.rsi < 30 ? "text-up" : "text-foreground"
          }`}>{fmt(trade.rsi, 1)}</div>
        </div>
        <div className="bg-surface-2/60 rounded p-2 text-center">
          <div className="text-gray-500">Vol×</div>
          <div className={`font-mono font-semibold ${trade.volume_ratio > 1.5 ? "text-up" : "text-foreground"}`}>
            {fmt(trade.volume_ratio, 1)}x
          </div>
        </div>
      </div>

      {/* Reasons */}
      <div className="mx-4 mb-3 space-y-1">
        {trade.reasons.slice(0, 3).map((r, i) => (
          <div key={i} className="flex items-start gap-1.5 text-xs text-gray-400">
            <span className={`mt-0.5 flex-shrink-0 w-1.5 h-1.5 rounded-full ${isLong ? "bg-up" : "bg-down"}`} />
            <span className="leading-relaxed">{r}</span>
          </div>
        ))}
      </div>

      {/* AI Analysis (collapsible) */}
      {analysisOpen && (
        <div className="mx-4 mb-3 bg-surface-2/40 rounded-lg p-3 text-xs text-gray-300 leading-relaxed border border-brand/20">
          {aiLoading && !aiText ? (
            <span className="text-brand animate-pulse">Analyzing with AI...</span>
          ) : (
            <span className="whitespace-pre-wrap">{aiText}</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="px-4 pb-4 flex gap-2">
        <button
          onClick={() => onSelect(trade)}
          className={`flex-1 text-xs font-medium py-2 rounded-lg transition-colors ${
            selected
              ? "bg-brand text-white"
              : "bg-surface-2 text-gray-300 hover:bg-surface-2/80"
          }`}
        >
          {selected ? "Selected" : "Size Position"}
        </button>
        <button
          onClick={runAiAnalysis}
          className="flex-1 text-xs font-medium py-2 rounded-lg bg-brand/10 text-brand hover:bg-brand/20 transition-colors"
        >
          {analysisOpen ? "Hide AI" : "AI Analyze"}
        </button>
      </div>
    </div>
  );
}
