"use client";

import { useStockStore } from "@/store/stockStore";
import { fmt } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface Props { ticker: string }

function Gauge({ value, min = 0, max = 100, label }: { value: number; min?: number; max?: number; label: string }) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const color = pct > 70 ? "bg-down" : pct < 30 ? "bg-up" : "bg-neutral";
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-400 mb-1">
        <span>{label}</span><span>{fmt(value)}</span>
      </div>
      <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
        <div className={cn("h-full rounded-full", color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function TechnicalsPanel({ ticker }: Props) {
  const candles = useStockStore((s) => s.candles[ticker]);
  const last = candles?.[candles.length - 1];

  if (!last) return (
    <div className="bg-surface-1 rounded-xl p-5 animate-pulse space-y-3">
      {[...Array(5)].map((_, i) => <div key={i} className="h-3 bg-surface-2 rounded" />)}
    </div>
  );

  const indicators = [
    { label: "RSI (14)",    value: last.RSI_14,           min: 0,   max: 100 },
    { label: "Stoch %K",   value: last.STOCHk_14_3_3,   min: 0,   max: 100 },
    { label: "Williams %R",value: last.WILLR_14,          min: -100, max: 0  },
    { label: "CCI (20)",   value: last.CCI_20_0_015,     min: -200, max: 200 },
    { label: "MFI (14)",   value: last.MFI_14,           min: 0,   max: 100 },
  ];

  return (
    <div className="bg-surface-1 rounded-xl p-5 space-y-5">
      <h3 className="text-sm font-medium text-gray-400">Technical Indicators</h3>

      <div className="space-y-3">
        {indicators.map((i) => (
          <Gauge key={i.label} label={i.label} value={i.value ?? 50} min={i.min} max={i.max} />
        ))}
      </div>

      {/* Key values */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {[
          ["MACD",    fmt(last.MACD_12_26_9)],
          ["Signal",  fmt(last.MACDs_12_26_9)],
          ["ADX",     fmt(last.ADX_14)],
          ["ATR",     fmt(last.ATRr_14)],
          ["OBV",     last.OBV ? (last.OBV / 1e6).toFixed(1) + "M" : "—"],
          ["Vol Ratio",fmt(last.vol_ratio)],
        ].map(([label, val]) => (
          <div key={label} className="bg-surface-2 rounded px-2 py-1.5 flex justify-between">
            <span className="text-gray-400">{label}</span>
            <span className="font-mono text-foreground">{val}</span>
          </div>
        ))}
      </div>

      {/* Moving averages */}
      <div>
        <p className="text-xs text-gray-400 mb-2">Moving Averages vs Price</p>
        {[["SMA 20", last.SMA_20], ["SMA 50", last.SMA_50], ["SMA 200", last.SMA_200]].map(([label, val]) => {
          const price = last.Close;
          const above = price > (val as number);
          return (
            <div key={label as string} className="flex justify-between text-xs mb-1">
              <span className="text-gray-400">{label}</span>
              <span className={above ? "text-up" : "text-down"}>
                {above ? "Above" : "Below"} · {fmt(val as number)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
