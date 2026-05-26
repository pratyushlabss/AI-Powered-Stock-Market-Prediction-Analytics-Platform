"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useStockStore } from "@/store/stockStore";
import { cn } from "@/lib/utils";

const HORIZONS = ["1d", "1w", "1m", "3m"] as const;
type Horizon = typeof HORIZONS[number];

interface Props { ticker: string }

export default function PredictionPanel({ ticker }: Props) {
  const { setPrediction } = useStockStore();
  const predictions = useStockStore((s) => s.predictions);
  const [loading, setLoading]   = useState<Horizon | null>(null);
  const [selected, setSelected] = useState<Horizon>("1d");

  const run = async (horizon: Horizon) => {
    setLoading(horizon);
    setSelected(horizon);
    try {
      const result = await api.predict(ticker, horizon);
      setPrediction(ticker, result);
    } finally {
      setLoading(null);
    }
  };

  const pred = predictions[ticker];

  return (
    <div className="bg-surface-1 rounded-xl p-5 space-y-4">
      <h3 className="text-sm font-medium text-gray-400">Price Forecast</h3>

      {/* Horizon selector */}
      <div className="flex gap-2">
        {HORIZONS.map((h) => (
          <button
            key={h}
            onClick={() => run(h)}
            disabled={loading !== null}
            className={cn(
              "flex-1 text-xs py-1.5 rounded-md font-medium transition-colors disabled:opacity-50",
              selected === h
                ? "bg-brand text-white"
                : "bg-surface-2 text-gray-400 hover:text-foreground"
            )}
          >
            {loading === h ? "…" : h.toUpperCase()}
          </button>
        ))}
      </div>

      {pred && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Direction</span>
            <span className={cn(
              "text-sm font-bold",
              pred.direction === "UP" ? "text-up" : pred.direction === "DOWN" ? "text-down" : "text-neutral"
            )}>
              {pred.direction === "UP" ? "▲" : pred.direction === "DOWN" ? "▼" : "—"} {pred.direction}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Probability</span>
            <span className="text-sm font-mono text-foreground">{(pred.probability * 100).toFixed(1)}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Risk/Reward</span>
            <span className="text-sm font-mono text-foreground">{pred.risk_reward ?? "—"}x</span>
          </div>
        </div>
      )}
    </div>
  );
}
