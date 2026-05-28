"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  change?: number;           // % change (positive = good, negative = bad)
  icon?: LucideIcon;
  color?: "brand" | "cyan" | "emerald" | "rose" | "violet" | "amber";
  loading?: boolean;
  invertChange?: boolean;    // for metrics where positive change = bad (e.g. volatility)
  delay?: number;
}

const COLOR_MAP = {
  brand:   { text: "text-brand",   bg: "bg-brand/10",   border: "border-brand/20",   glow: "shadow-glow-brand" },
  cyan:    { text: "text-cyan",    bg: "bg-cyan/10",    border: "border-cyan/20",    glow: "shadow-glow-cyan"  },
  emerald: { text: "text-up",      bg: "bg-up/10",      border: "border-up/20",      glow: "shadow-glow-emerald" },
  rose:    { text: "text-down",    bg: "bg-down/10",    border: "border-down/20",    glow: "shadow-glow-rose"  },
  violet:  { text: "text-violet",  bg: "bg-violet/10",  border: "border-violet/20",  glow: "shadow-glow-violet"},
  amber:   { text: "text-amber",   bg: "bg-amber/10",   border: "border-amber/20",   glow: "" },
};

export default function StatCard({
  label, value, sub, change, icon: Icon,
  color = "brand", loading = false, invertChange = false, delay = 0,
}: Props) {
  const c = COLOR_MAP[color];
  const isPositive = invertChange ? (change ?? 0) < 0 : (change ?? 0) > 0;
  const isNegative = invertChange ? (change ?? 0) > 0 : (change ?? 0) < 0;

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-8 w-32" />
        <div className="skeleton h-3 w-20" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
      className={`glass-card rounded-2xl p-5 border ${c.border} hover:${c.glow} transition-all duration-300 group`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs font-semibold text-white/40 uppercase tracking-wider">{label}</span>
        {Icon && (
          <div className={`w-8 h-8 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center`}>
            <Icon size={14} className={c.text} />
          </div>
        )}
      </div>

      {/* Value */}
      <div className={`text-2xl font-bold ${c.text} num leading-none mb-2`}>
        {value}
      </div>

      {/* Sub + change */}
      <div className="flex items-center gap-2">
        {change !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-1.5 py-0.5 rounded-md ${
            isPositive ? "text-up bg-up/10" : isNegative ? "text-down bg-down/10" : "text-white/40 bg-white/5"
          }`}>
            {isPositive ? <TrendingUp size={10} /> : isNegative ? <TrendingDown size={10} /> : <Minus size={10} />}
            <span>{Math.abs(change ?? 0).toFixed(2)}%</span>
          </div>
        )}
        {sub && <span className="text-xs text-white/30">{sub}</span>}
      </div>

      {/* Bottom glow bar */}
      <div className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-b-2xl bg-gradient-to-r from-transparent via-current to-transparent ${c.text} opacity-0 group-hover:opacity-30 transition-opacity`} />
    </motion.div>
  );
}
