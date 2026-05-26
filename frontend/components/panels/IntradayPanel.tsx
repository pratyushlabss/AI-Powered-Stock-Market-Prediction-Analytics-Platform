"use client";

import { useStockStore } from "@/store/stockStore";
import { fmt } from "@/lib/utils";

interface Props { ticker: string }

export default function IntradayPanel({ ticker }: Props) {
  const candles = useStockStore((s) => s.candles[ticker]);
  const last = candles?.[candles.length - 1];

  if (!last) return null;

  const pivot = last.pivot ?? 0;
  const levels = [
    { label: "R2", value: last.r2 ?? 0, color: "text-down" },
    { label: "R1", value: last.r1 ?? 0, color: "text-down/70" },
    { label: "Pivot", value: pivot,     color: "text-neutral" },
    { label: "S1", value: last.s1 ?? 0, color: "text-up/70" },
    { label: "S2", value: last.s2 ?? 0, color: "text-up" },
  ];

  return (
    <div className="bg-surface-1 rounded-xl p-5 space-y-3">
      <h3 className="text-sm font-medium text-gray-400">Intraday Levels</h3>
      <div className="space-y-2">
        {levels.map((l) => (
          <div key={l.label} className="flex items-center justify-between">
            <span className="text-xs text-gray-400">{l.label}</span>
            <span className={`text-sm font-mono ${l.color}`}>{fmt(l.value)}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs mt-2">
        <div className="bg-surface-2 rounded p-2">
          <p className="text-gray-400">Day High</p>
          <p className="font-mono text-foreground">{fmt(last.High)}</p>
        </div>
        <div className="bg-surface-2 rounded p-2">
          <p className="text-gray-400">Day Low</p>
          <p className="font-mono text-foreground">{fmt(last.Low)}</p>
        </div>
      </div>
    </div>
  );
}
