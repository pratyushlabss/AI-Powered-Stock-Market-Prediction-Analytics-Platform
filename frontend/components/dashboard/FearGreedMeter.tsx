"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface FGData {
  score: number;
  label: string;
  vix: number;
  components: Record<string, number>;
}

const ZONES = [
  { label: "Extreme Fear", range: [0,  25], color: "#f43f5e", from: 180, sweep: 45 },
  { label: "Fear",         range: [25, 45], color: "#fb923c", from: 135, sweep: 36 },
  { label: "Neutral",      range: [45, 55], color: "#fbbf24", from:  99, sweep: 18 },
  { label: "Greed",        range: [55, 75], color: "#4ade80", from:  81, sweep: 36 },
  { label: "Extreme Greed",range: [75,100], color: "#34d399", from:  45, sweep: 45 },
];

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function arc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const s = polar(cx, cy, r, startDeg);
  const e = polar(cx, cy, r, endDeg);
  const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  const sweep = endDeg < startDeg ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} ${sweep} ${e.x} ${e.y}`;
}

export default function FearGreedMeter() {
  const [data, setData]     = useState<FGData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/fear-greed")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const CX = 100, CY = 100, R = 72, INNER = 52;
  const score   = data?.score ?? 50;
  // Needle: 0 = 180°, 100 = 0°
  const needleAngle = 180 - (score / 100) * 180;
  const np = polar(CX, CY, R * 0.72, needleAngle);
  const activeZone = ZONES.find(z => score >= z.range[0] && score < z.range[1]) ?? ZONES[2];

  return (
    <div className="glass-card rounded-2xl p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white/70">Fear &amp; Greed</h3>
          <p className="text-xs text-white/30 mt-0.5">Market sentiment index</p>
        </div>
        {data && (
          <div className="text-right">
            <div className="text-xs text-white/30">VIX</div>
            <div className="text-sm font-bold font-mono text-amber">{data.vix}</div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="skeleton w-40 h-40 rounded-full" />
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center">
          <svg viewBox="0 0 200 120" className="w-full max-w-[260px]">
            {/* Zone arcs */}
            {ZONES.map((z) => (
              <path
                key={z.label}
                d={arc(CX, CY, R, z.from, z.from - z.sweep)}
                fill="none"
                stroke={z.color}
                strokeWidth="14"
                strokeLinecap="round"
                opacity={score >= z.range[0] && score < z.range[1] ? 1 : 0.25}
              />
            ))}

            {/* Inner circle */}
            <circle cx={CX} cy={CY} r={INNER} fill="rgba(13,18,30,0.9)" />

            {/* Score */}
            <text x={CX} y={CY - 8} textAnchor="middle" fontSize="22" fontWeight="700"
              fill={activeZone.color} fontFamily="JetBrains Mono, monospace">
              {score}
            </text>
            <text x={CX} y={CY + 10} textAnchor="middle" fontSize="9" fill="rgba(255,255,255,0.5)"
              fontFamily="Inter, sans-serif">
              {data?.label ?? "Neutral"}
            </text>

            {/* Needle */}
            <motion.line
              x1={CX} y1={CY}
              x2={np.x} y2={np.y}
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              initial={{ rotate: 0 }}
              animate={{ opacity: 1 }}
            />
            <circle cx={CX} cy={CY} r="4" fill="white" />
          </svg>

          {/* Zone labels */}
          <div className="flex justify-between w-full max-w-[260px] mt-1 px-1">
            <span className="text-[10px] text-rose/60">Fear</span>
            <span className="text-[10px] text-amber/60">Neutral</span>
            <span className="text-[10px] text-up/60">Greed</span>
          </div>

          {/* Components */}
          {data?.components && Object.keys(data.components).length > 0 && (
            <div className="grid grid-cols-2 gap-2 mt-4 w-full">
              {Object.entries(data.components).map(([k, v]) => (
                <div key={k} className="bg-surface-1 rounded-lg px-3 py-2">
                  <div className="text-[10px] text-white/35 capitalize mb-1">{k}</div>
                  <div className="h-1 bg-surface-2 rounded-full">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${v}%`, background: `hsl(${v * 1.2}, 70%, 55%)` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
