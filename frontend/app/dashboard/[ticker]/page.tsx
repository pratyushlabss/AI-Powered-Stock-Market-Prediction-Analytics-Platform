"use client";

import CandlestickChart  from "@/components/charts/CandlestickChart";
import AISignalPanel     from "@/components/panels/AISignalPanel";
import PredictionPanel   from "@/components/panels/PredictionPanel";
import TechnicalsPanel   from "@/components/panels/TechnicalsPanel";
import SentimentPanel    from "@/components/panels/SentimentPanel";
import RiskPanel         from "@/components/panels/RiskPanel";
import IntradayPanel     from "@/components/panels/IntradayPanel";
import ChatBot           from "@/components/ChatBot";
import GlassCard         from "@/components/ui/GlassCard";
import { useStockStore } from "@/store/stockStore";
import { useEffect, useState } from "react";
import { api }           from "@/lib/api";
import Link              from "next/link";
import { motion }        from "framer-motion";
import { ArrowLeft, TrendingUp, TrendingDown, Star, ExternalLink } from "lucide-react";
import useSWR            from "swr";

interface Props {
  params: { ticker: string };
}

export default function TickerPage({ params }: Props) {
  const { ticker } = params;
  const { setQuote, setCandles, setPrediction } = useStockStore();
  const quote = useStockStore((s) => s.quotes[ticker]);
  const [tab, setTab] = useState<"overview" | "signals" | "sentiment" | "chat">("overview");

  const { data: quoteData } = useSWR(["quote", ticker], () => api.getQuote(ticker) as any, { refreshInterval: 15_000 });

  useEffect(() => {
    (async () => {
      const [q, candles] = await Promise.all([
        api.getQuote(ticker),
        api.getCandles(ticker),
      ]);
      setQuote(ticker, q);
      setCandles(ticker, candles as any[]);
      try {
        const prediction = await api.predict(ticker, "1d");
        setPrediction(ticker, prediction);
      } catch { /* no model trained yet */ }
    })();
  }, [ticker, setQuote, setCandles, setPrediction]);

  const price     = (quoteData as any)?.price     ?? (quote as any)?.price;
  const changePct = (quoteData as any)?.change_pct ?? (quote as any)?.change_pct;
  const isUp      = (changePct ?? 0) >= 0;
  const isIndian  = ticker.endsWith(".NS") || ticker.endsWith(".BO");

  return (
    <div className="p-6 space-y-5 min-h-full bg-dots">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-white/30 hover:text-white/70 transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-white tracking-tight">{ticker}</h1>
              {isIndian && <span className="text-xs px-1.5 py-0.5 rounded-md bg-brand/10 border border-brand/20 text-brand">NSE</span>}
            </div>
            <p className="text-xs text-white/30 mt-0.5">Real-time market data · AI analysis</p>
          </div>
        </div>

        {price != null && (
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-black font-mono text-white">
                {isIndian ? "₹" : "$"}{price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
              <div className={`flex items-center justify-end gap-1 text-sm font-semibold ${isUp ? "text-up" : "text-down"}`}>
                {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {isUp ? "+" : ""}{changePct?.toFixed(2)}%
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-surface-1/50 rounded-xl p-1 border border-white/[0.05] w-fit">
        {(["overview", "signals", "sentiment", "chat"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${
              tab === t
                ? "bg-brand text-white shadow-glow-brand"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            {t === "chat" ? "AI Chat" : t}
          </button>
        ))}
      </div>

      {/* Main content */}
      {tab === "overview" && (
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-12">
            <GlassCard padding="none" className="overflow-hidden">
              <CandlestickChart ticker={ticker} />
            </GlassCard>
          </div>
          <div className="col-span-12 lg:col-span-4 space-y-4">
            <AISignalPanel  ticker={ticker} />
            <PredictionPanel ticker={ticker} />
          </div>
          <div className="col-span-12 lg:col-span-4 space-y-4">
            <TechnicalsPanel ticker={ticker} />
          </div>
          <div className="col-span-12 lg:col-span-4 space-y-4">
            <RiskPanel      ticker={ticker} />
            <IntradayPanel  ticker={ticker} />
          </div>
        </div>
      )}

      {tab === "signals" && (
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-12 lg:col-span-6">
            <AISignalPanel  ticker={ticker} />
          </div>
          <div className="col-span-12 lg:col-span-6">
            <PredictionPanel ticker={ticker} />
          </div>
          <div className="col-span-12">
            <TechnicalsPanel ticker={ticker} />
          </div>
        </div>
      )}

      {tab === "sentiment" && (
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-12 lg:col-span-7">
            <SentimentPanel ticker={ticker} />
          </div>
          <div className="col-span-12 lg:col-span-5">
            <RiskPanel ticker={ticker} />
          </div>
        </div>
      )}

      {tab === "chat" && (
        <GlassCard padding="none" glow="brand" className="overflow-hidden">
          <ChatBot ticker={ticker} />
        </GlassCard>
      )}
    </div>
  );
}
