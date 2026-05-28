"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Clock, Wifi, WifiOff, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";

interface MarketDot { label: string; open: boolean; time: string; flag: string }

export default function TopBar() {
  const [query,   setQuery]   = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [focused, setFocused] = useState(false);
  const [markets, setMarkets] = useState<MarketDot[]>([]);
  const [aiOnline, setAiOnline] = useState(true);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  /* ── Market status ─────────────────────────────────────────── */
  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.intradayMarketStatus() as any;
        setMarkets([
          { label: "NSE",   open: res.india.is_open, time: res.india.local_time + " IST", flag: "🇮🇳" },
          { label: "NYSE",  open: res.usa.is_open,   time: res.usa.local_time + " ET",    flag: "🇺🇸" },
        ]);
      } catch { setMarkets([]); }
    };
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, []);

  /* ── Keyboard shortcut: ⌘K ────────────────────────────────── */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  /* ── Search ────────────────────────────────────────────────── */
  useEffect(() => {
    if (query.length < 1) { setResults([]); return; }
    const t = setTimeout(async () => {
      try {
        const r = await api.searchStocks(query) as any[];
        setResults(r.slice(0, 6));
      } catch { setResults([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const navigate = (ticker: string) => {
    setQuery(""); setResults([]); setFocused(false);
    router.push(`/dashboard/${ticker}`);
  };

  return (
    <header className="sticky top-0 z-20 h-14 glass border-b border-white/[0.06] flex items-center gap-4 px-6">

      {/* Search */}
      <div className="relative flex-1 max-w-md">
        <div className={`flex items-center gap-2 rounded-xl px-3 py-2 border transition-all ${
          focused
            ? "bg-surface-1 border-brand/40 shadow-glow-brand"
            : "bg-surface-1/60 border-white/[0.06] hover:border-white/10"
        }`}>
          <Search size={13} className="text-white/30 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            placeholder="Search ticker or company…"
            className="flex-1 bg-transparent text-sm text-white placeholder-white/25 outline-none"
          />
          <kbd className="hidden sm:block text-[10px] text-white/20 bg-white/[0.05] px-1.5 py-0.5 rounded border border-white/10">
            ⌘K
          </kbd>
        </div>

        {/* Dropdown results */}
        {focused && results.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1.5 glass-strong rounded-xl border border-white/[0.08] overflow-hidden z-50 shadow-elevated">
            {results.map((r: any, i: number) => (
              <button
                key={i}
                onMouseDown={() => navigate(r.ticker || r.symbol || r.shortname)}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.05] transition-colors text-left"
              >
                <span className="text-xs font-bold font-mono text-brand w-14 flex-shrink-0">{r.ticker || r.symbol}</span>
                <span className="text-xs text-white/60 truncate">{r.name || r.longname || r.shortname}</span>
                {r.exchange && <span className="text-[10px] text-white/25 ml-auto">{r.exchange}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Market status dots */}
      <div className="hidden md:flex items-center gap-3">
        {markets.map((m) => (
          <div key={m.label} className="flex items-center gap-1.5">
            <span className="text-sm leading-none">{m.flag}</span>
            <div className={`w-1.5 h-1.5 rounded-full ${m.open ? "bg-up animate-pulse" : "bg-white/20"}`} />
            <span className="text-xs font-medium text-white/50">{m.label}</span>
            <span className="text-[10px] font-mono text-white/25">{m.time}</span>
          </div>
        ))}
      </div>

      {/* AI status */}
      <div className={`flex items-center gap-1.5 text-xs font-medium ml-auto ${aiOnline ? "text-up" : "text-white/30"}`}>
        {aiOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
        <span className="hidden sm:block">{aiOnline ? "AI Online" : "AI Offline"}</span>
      </div>
    </header>
  );
}
