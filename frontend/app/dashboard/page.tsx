"use client";

import { useState } from "react";
import Link from "next/link";
import MarketOverview from "@/components/MarketOverview";
import Watchlist from "@/components/Watchlist";
import ChatBot from "@/components/ChatBot";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) router.push(`/dashboard/${search.trim().toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">AlphaAI Quant</h1>
          <p className="text-sm text-gray-400">Hybrid ML + LLM prediction platform</p>
          <div className="flex gap-2 mt-2">
            <Link
              href="/dashboard/intraday"
              className="inline-flex items-center gap-1.5 text-xs bg-brand/15 hover:bg-brand/25 text-brand px-3 py-1.5 rounded-full font-medium transition-colors"
            >
              ⚡ Intraday Signals
            </Link>
          </div>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticker (AAPL, RELIANCE.NS…)"
            className="bg-surface-1 border border-surface-2 text-foreground text-sm rounded-lg px-4 py-2 w-72 focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            className="bg-brand hover:bg-brand-dark text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            Analyze
          </button>
        </form>
      </div>

      {/* Market Overview */}
      <MarketOverview />

      {/* Main content: watchlist + chatbot side by side */}
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8">
          <Watchlist />
        </div>
        <div className="col-span-12 lg:col-span-4">
          <ChatBot />
        </div>
      </div>
    </div>
  );
}
