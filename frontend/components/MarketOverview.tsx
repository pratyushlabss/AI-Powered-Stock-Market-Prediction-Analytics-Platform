"use client";

import useSWR from "swr";
import { api } from "@/lib/api";
import { cn, fmtPct } from "@/lib/utils";
import Link from "next/link";

const INDICES = ["^GSPC", "^IXIC", "^NSEI", "^BSESN"];
const LABELS: Record<string, string> = {
  "^GSPC": "S&P 500", "^IXIC": "Nasdaq", "^NSEI": "Nifty 50", "^BSESN": "Sensex"
};

export default function MarketOverview() {
  const { data } = useSWR("market-overview", api.getMarketOverview, { refreshInterval: 30_000 });

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {((data as any[]) ?? INDICES.map((t) => ({ ticker: t, price: null, change_pct: null }))).map((q: any) => {
        const label = LABELS[q.ticker] ?? q.ticker;
        const isPos = (q.change_pct ?? 0) >= 0;
        return (
          <div key={q.ticker} className="bg-surface-1 rounded-xl p-4 hover:bg-surface-2 transition-colors">
            <p className="text-xs text-gray-400">{label}</p>
            <p className="text-lg font-bold text-foreground mt-1">
              {q.price != null ? q.price.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—"}
            </p>
            <p className={cn("text-sm font-medium mt-0.5", isPos ? "text-up" : "text-down")}>
              {q.change_pct != null ? fmtPct(q.change_pct) : "—"}
            </p>
          </div>
        );
      })}
    </div>
  );
}
