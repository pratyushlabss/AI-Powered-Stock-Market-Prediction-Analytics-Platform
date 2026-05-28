"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface HeatCell {
  ticker: string;
  sector: string;
  pct: number;
  price: number;
}

function heatColor(pct: number): string {
  if (pct >  3)  return "rgba(52, 211, 153, 0.90)";
  if (pct >  1.5)return "rgba(52, 211, 153, 0.60)";
  if (pct >  0.5)return "rgba(52, 211, 153, 0.35)";
  if (pct > -0.5)return "rgba(255, 255, 255, 0.07)";
  if (pct > -1.5)return "rgba(244, 63, 94, 0.35)";
  if (pct > -3)  return "rgba(244, 63, 94, 0.60)";
  return                 "rgba(244, 63, 94, 0.90)";
}

function textColor(pct: number): string {
  if (Math.abs(pct) < 0.5) return "text-white/50";
  return pct > 0 ? "text-up" : "text-down";
}

export default function MarketHeatmap() {
  const [cells,   setCells]   = useState<HeatCell[]>([]);
  const [loading, setLoading] = useState(true);
  const [view,    setView]    = useState<"sector" | "all">("all");

  useEffect(() => {
    fetch("/api/analytics/market-heatmap")
      .then((r) => r.json())
      .then((d: HeatCell[]) => { setCells(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const grouped = cells.reduce((acc, c) => {
    (acc[c.sector] = acc[c.sector] || []).push(c);
    return acc;
  }, {} as Record<string, HeatCell[]>);

  return (
    <div className="glass-card rounded-2xl p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white/70">Market Heatmap</h3>
          <p className="text-xs text-white/30 mt-0.5">Daily % change by stock</p>
        </div>
        <div className="flex gap-1 bg-surface-1 rounded-lg p-0.5 border border-white/[0.06]">
          {(["all", "sector"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`text-[10px] px-2.5 py-1 rounded-md transition-colors capitalize ${
                view === v ? "bg-brand text-white" : "text-white/40 hover:text-white/70"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 grid grid-cols-6 gap-1.5 auto-rows-fr">
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} className="skeleton rounded-lg min-h-[48px]" />
          ))}
        </div>
      ) : view === "all" ? (
        <div className="flex-1 grid grid-cols-6 gap-1.5 content-start">
          {cells.map((c, i) => (
            <motion.a
              key={c.ticker}
              href={`/dashboard/${c.ticker}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.02, duration: 0.2 }}
              className="flex flex-col items-center justify-center rounded-lg p-2 min-h-[52px] border border-white/[0.04] hover:border-white/20 transition-all cursor-pointer"
              style={{ background: heatColor(c.pct) }}
            >
              <span className="text-[10px] font-bold text-white truncate w-full text-center">
                {c.ticker.replace(".NS", "").replace(".BO", "")}
              </span>
              <span className={`text-[10px] font-semibold num ${textColor(c.pct)}`}>
                {c.pct > 0 ? "+" : ""}{c.pct.toFixed(1)}%
              </span>
            </motion.a>
          ))}
        </div>
      ) : (
        <div className="flex-1 space-y-3 overflow-y-auto">
          {Object.entries(grouped).map(([sector, stocks]) => (
            <div key={sector}>
              <div className="text-[10px] font-semibold text-white/30 uppercase tracking-wider mb-1.5">
                {sector}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {stocks.map((c) => (
                  <a
                    key={c.ticker}
                    href={`/dashboard/${c.ticker}`}
                    className="flex flex-col items-center justify-center rounded-lg p-1.5 min-h-[44px] border border-white/[0.04] hover:border-white/20 transition-all"
                    style={{ background: heatColor(c.pct) }}
                  >
                    <span className="text-[9px] font-bold text-white truncate">{c.ticker.replace(".NS","")}</span>
                    <span className={`text-[9px] num ${textColor(c.pct)}`}>{c.pct > 0 ? "+" : ""}{c.pct}%</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-3 mt-3 pt-3 border-t border-white/[0.05]">
        <span className="text-[10px] text-white/25">Scale:</span>
        {[
          { label: ">3%",  color: "rgba(52,211,153,0.9)" },
          { label: "1.5%", color: "rgba(52,211,153,0.5)" },
          { label: "0%",   color: "rgba(255,255,255,0.07)" },
          { label: "-1.5%",color: "rgba(244,63,94,0.5)" },
          { label: "<-3%", color: "rgba(244,63,94,0.9)" },
        ].map((l) => (
          <div key={l.label} className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ background: l.color }} />
            <span className="text-[9px] text-white/30">{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
