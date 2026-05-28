"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface SectorRow {
  sector: string;
  ticker: string;
  pct_1d: number;
  pct_5d: number;
  price: number;
}

export default function SectorPerformance() {
  const [data,    setData]    = useState<SectorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view,    setView]    = useState<"1d" | "5d">("1d");

  useEffect(() => {
    fetch("/api/analytics/sector-performance")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const sorted = [...data].sort((a, b) =>
    view === "1d" ? b.pct_1d - a.pct_1d : b.pct_5d - a.pct_5d
  );
  const maxAbs = Math.max(...sorted.map((r) => Math.abs(view === "1d" ? r.pct_1d : r.pct_5d)), 1);

  return (
    <div className="glass-card rounded-2xl p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white/70">Sector Performance</h3>
          <p className="text-xs text-white/30 mt-0.5">SPDR sector ETFs</p>
        </div>
        <div className="flex gap-1 bg-surface-1 rounded-lg p-0.5 border border-white/[0.06]">
          {(["1d", "5d"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`text-[10px] px-2.5 py-1 rounded-md transition-colors ${
                view === v ? "bg-brand text-white" : "text-white/40 hover:text-white/70"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-8 rounded-lg" />
            ))
          : sorted.map((row, i) => {
              const val    = view === "1d" ? row.pct_1d : row.pct_5d;
              const isPos  = val >= 0;
              const barPct = Math.abs(val) / maxAbs;

              return (
                <motion.div
                  key={row.sector}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.3 }}
                  className="flex items-center gap-3 group"
                >
                  {/* Sector name */}
                  <div className="w-28 flex-shrink-0">
                    <div className="text-xs font-medium text-white/70 truncate">{row.sector}</div>
                    <div className="text-[10px] text-white/25 font-mono">{row.ticker}</div>
                  </div>

                  {/* Bar */}
                  <div className="flex-1 relative h-6 bg-surface-1 rounded-md overflow-hidden border border-white/[0.04]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${barPct * 100}%` }}
                      transition={{ delay: i * 0.04 + 0.1, duration: 0.6, ease: "easeOut" }}
                      className={`absolute top-0 h-full rounded-md ${
                        isPos
                          ? "right-1/2 bg-gradient-to-l from-up/80 to-up/20"
                          : "left-1/2 bg-gradient-to-r from-down/80 to-down/20"
                      }`}
                      style={isPos ? { right: "50%" } : { left: "50%" }}
                    />
                    {/* Center line */}
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/10" />
                  </div>

                  {/* Value */}
                  <div className={`w-16 text-right text-xs font-bold font-mono ${isPos ? "text-up" : "text-down"}`}>
                    {isPos ? "+" : ""}{val.toFixed(2)}%
                  </div>
                </motion.div>
              );
            })}
      </div>
    </div>
  );
}
