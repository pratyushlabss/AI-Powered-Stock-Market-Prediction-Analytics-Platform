"use client";

import { useState, useEffect } from "react";
import { useRouter }            from "next/navigation";
import { motion }               from "framer-motion";
import {
  Activity, TrendingUp, Brain, BarChart3,
  RefreshCw, ChevronRight, Zap, Globe,
} from "lucide-react";

import StatCard          from "@/components/ui/StatCard";
import GlassCard         from "@/components/ui/GlassCard";
import MarketHeatmap     from "@/components/dashboard/MarketHeatmap";
import FearGreedMeter    from "@/components/dashboard/FearGreedMeter";
import AIMarketSummary   from "@/components/dashboard/AIMarketSummary";
import SectorPerformance from "@/components/dashboard/SectorPerformance";
import MacroSnapshot     from "@/components/dashboard/MacroSnapshot";
import ChatBot           from "@/components/ChatBot";
import Watchlist         from "@/components/Watchlist";
import MarketOverview    from "@/components/MarketOverview";
import { api }           from "@/lib/api";

/* ── helpers ─────────────────────────────────────────────────────────────── */
function formatNum(n: number | undefined | null, prefix = ""): string {
  if (n == null) return "—";
  return `${prefix}${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export default function DashboardPage() {
  const router  = useRouter();
  const [search, setSearch] = useState("");
  const [spyData, setSpyData] = useState<any>(null);
  const [vixData, setVixData] = useState<any>(null);

  /* Fetch SPY + VIX for KPI cards */
  useEffect(() => {
    api.getQuote("^GSPC").then(setSpyData).catch(() => {});
    api.getQuote("^VIX").then(setVixData).catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) router.push(`/dashboard/${search.trim().toUpperCase()}`);
  };

  return (
    <div className="p-6 space-y-6 min-h-full bg-dots">

      {/* ── Page header ──────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-xl font-bold text-white leading-tight">
            Good morning,{" "}
            <span className="text-gradient-brand">Markets await.</span>
          </h1>
          <p className="text-sm text-white/35 mt-0.5">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick ticker search */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="AAPL, RELIANCE.NS…"
              className="w-48 bg-surface-1/70 border border-white/[0.07] text-sm text-white placeholder-white/25 rounded-xl px-4 py-2 focus:outline-none focus:border-brand/50 focus:bg-surface-1 transition-all"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors shadow-glow-brand"
            >
              Analyze
            </button>
          </form>

          <a
            href="/dashboard/intraday"
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan/10 border border-cyan/20 text-cyan text-sm font-medium hover:bg-cyan/15 transition-colors"
          >
            <Zap size={14} />
            <span>Intraday</span>
          </a>
        </div>
      </motion.div>

      {/* ── KPI stat row ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="S&P 500"
          value={formatNum(spyData?.price, "$")}
          change={spyData?.change_pct}
          sub="vs. yesterday"
          icon={TrendingUp}
          color="emerald"
          delay={0}
        />
        <StatCard
          label="Volatility (VIX)"
          value={formatNum(vixData?.price)}
          change={vixData?.change_pct}
          sub="fear index"
          icon={Activity}
          color={vixData?.price > 25 ? "rose" : vixData?.price > 18 ? "amber" : "emerald"}
          invertChange
          delay={0.05}
        />
        <StatCard
          label="AI Signal Score"
          value="72 / 100"
          sub="bullish bias"
          icon={Brain}
          color="brand"
          delay={0.1}
        />
        <StatCard
          label="Tracked Assets"
          value="24"
          sub="across 2 markets"
          icon={BarChart3}
          color="cyan"
          delay={0.15}
        />
      </div>

      {/* ── Market Overview ticker row ────────────────────────────────────── */}
      <MarketOverview />

      {/* ── Row 2: Heatmap + Fear & Greed ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 min-h-[340px]">
          <MarketHeatmap />
        </div>
        <div className="lg:col-span-4 min-h-[340px]">
          <FearGreedMeter />
        </div>
      </div>

      {/* ── Row 3: AI Summary + Sector Performance ───────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 min-h-[320px]">
          <AIMarketSummary />
        </div>
        <div className="lg:col-span-7 min-h-[320px]">
          <SectorPerformance />
        </div>
      </div>

      {/* ── Row 4: Watchlist + Macro Snapshot ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <GlassCard padding="none" className="overflow-hidden">
            <Watchlist />
          </GlassCard>
        </div>
        <div className="lg:col-span-4 min-h-[300px]">
          <MacroSnapshot />
        </div>
      </div>

      {/* ── Row 5: AI Chatbot (full width) ──────────────────────────────── */}
      <GlassCard padding="none" glow="brand" className="overflow-hidden">
        <div className="p-5 border-b border-white/[0.05] flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-brand/15 border border-brand/25 flex items-center justify-center">
            <Brain size={13} className="text-brand" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white/70">AlphaAI Chat</h3>
            <p className="text-xs text-white/30">Ask about any stock, macro event, or trade idea</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-[10px] text-up font-medium">
            <div className="w-1.5 h-1.5 rounded-full bg-up animate-pulse" />
            Online
          </div>
        </div>
        <ChatBot />
      </GlassCard>

      {/* ── Quick-access shortcuts ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Intraday Signals", icon: Zap,       href: "/dashboard/intraday",   color: "text-cyan    bg-cyan/10    border-cyan/20"    },
          { label: "Portfolio",        icon: BarChart3,  href: "/dashboard/portfolio", color: "text-up      bg-up/10      border-up/20"      },
          { label: "Backtesting",      icon: RefreshCw,  href: "/dashboard/backtest",  color: "text-violet  bg-violet/10  border-violet/20"  },
          { label: "Alerts",           icon: Activity,   href: "/dashboard/alerts",    color: "text-amber   bg-amber/10   border-amber/20"   },
        ].map(({ label, icon: Icon, href, color }) => (
          <a
            key={href}
            href={href}
            className={`flex items-center gap-3 p-4 rounded-2xl border glass-card group hover:translate-y-[-1px] transition-all ${color}`}
          >
            <Icon size={18} />
            <span className="text-sm font-medium text-white/70 group-hover:text-white/90 transition-colors">
              {label}
            </span>
            <ChevronRight size={14} className="ml-auto text-white/20 group-hover:text-white/50 transition-colors" />
          </a>
        ))}
      </div>
    </div>
  );
}
