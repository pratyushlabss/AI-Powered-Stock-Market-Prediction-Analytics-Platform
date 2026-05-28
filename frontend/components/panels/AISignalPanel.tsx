"use client";

import { useStockStore } from "@/store/stockStore";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props { ticker: string }

export default function AISignalPanel({ ticker }: Props) {
  const prediction = useStockStore((s) => s.predictions[ticker]);

  if (!prediction) {
    return (
      <div className="bg-surface-1 rounded-xl p-5 animate-pulse">
        <div className="h-4 bg-surface-2 rounded w-24 mb-4" />
        <div className="h-12 bg-surface-2 rounded" />
      </div>
    );
  }

  const { signal, direction, confidence, component_scores, current_price, price_target, stop_loss, risk_reward } = prediction;

  const signalMap: Record<string, { color: string; bg: string; Icon: typeof TrendingUp }> = {
    BUY:  { color: "text-up",      bg: "bg-up/10 border-up/30",           Icon: TrendingUp  },
    SELL: { color: "text-down",    bg: "bg-down/10 border-down/30",       Icon: TrendingDown },
    HOLD: { color: "text-neutral", bg: "bg-neutral/10 border-neutral/30", Icon: Minus },
  };
  const signalConfig = signalMap[signal] ?? { color: "text-gray-400", bg: "bg-surface-2 border-surface-2", Icon: Minus };

  return (
    <div className="bg-surface-1 rounded-xl p-5 space-y-4">
      <h3 className="text-sm font-medium text-gray-400">AI Signal</h3>

      {/* Main signal */}
      <div className={cn("border rounded-lg p-4 flex items-center justify-between", signalConfig.bg)}>
        <div>
          <p className={cn("text-3xl font-black", signalConfig.color)}>{signal}</p>
          <p className="text-xs text-gray-400 mt-1">{direction} · {confidence}% confidence</p>
        </div>
        <signalConfig.Icon size={32} className={signalConfig.color} />
      </div>

      {/* Confidence bar */}
      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Confidence</span><span>{confidence}%</span>
        </div>
        <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all", signal === "BUY" ? "bg-up" : signal === "SELL" ? "bg-down" : "bg-neutral")}
            style={{ width: `${confidence}%` }}
          />
        </div>
      </div>

      {/* Price levels */}
      {current_price && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-surface-2 rounded-lg p-2">
            <p className="text-xs text-gray-400">Stop Loss</p>
            <p className="text-sm font-mono text-down">{stop_loss?.toFixed(2)}</p>
          </div>
          <div className="bg-surface-2 rounded-lg p-2">
            <p className="text-xs text-gray-400">Current</p>
            <p className="text-sm font-mono text-foreground">{current_price?.toFixed(2)}</p>
          </div>
          <div className="bg-surface-2 rounded-lg p-2">
            <p className="text-xs text-gray-400">Target</p>
            <p className="text-sm font-mono text-up">{price_target?.toFixed(2)}</p>
          </div>
        </div>
      )}

      {/* Component scores */}
      {component_scores && (
        <div className="space-y-1.5">
          <p className="text-xs text-gray-400 font-medium">Model Breakdown</p>
          {Object.entries(component_scores).map(([model, score]) => (
            <div key={model} className="flex items-center gap-2">
              <span className="text-xs text-gray-400 w-20 capitalize">{model}</span>
              <div className="flex-1 h-1 bg-surface-2 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full"
                  style={{ width: `${(score as number) * 100}%` }}
                />
              </div>
              <span className="text-xs text-gray-400 w-10 text-right">{((score as number) * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
