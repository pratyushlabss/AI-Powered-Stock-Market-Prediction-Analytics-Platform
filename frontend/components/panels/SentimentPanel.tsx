"use client";

import useSWR from "swr";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Props { ticker: string }

const fetcher = (ticker: string) => api.getSentiment(ticker);

export default function SentimentPanel({ ticker }: Props) {
  const { data: rawData, isLoading } = useSWR(["sentiment", ticker], () => fetcher(ticker), { refreshInterval: 60_000 });
  const data = rawData as any;

  if (isLoading) return (
    <div className="bg-surface-1 rounded-xl p-5 animate-pulse space-y-3">
      {[...Array(3)].map((_, i) => <div key={i} className="h-4 bg-surface-2 rounded" />)}
    </div>
  );

  const labelColorMap: Record<string, string> = {
    BULLISH: "text-up",
    BEARISH: "text-down",
    NEUTRAL: "text-neutral",
  };
  const labelColor = labelColorMap[data?.label ?? "NEUTRAL"] ?? "text-neutral";

  const scorePct = data ? (((data.overall_score ?? 0) + 1) / 2) * 100 : 50;

  return (
    <div className="bg-surface-1 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-400">Market Sentiment</h3>
        <span className={cn("text-sm font-bold", labelColor)}>{data?.label ?? "—"}</span>
      </div>

      {/* Sentiment bar */}
      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Bearish</span><span>Bullish</span>
        </div>
        <div className="h-2 bg-surface-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-down via-neutral to-up"
            style={{ clipPath: `inset(0 ${100 - scorePct}% 0 0)` }}
          />
        </div>
      </div>

      {/* Sub-scores */}
      <div className="grid grid-cols-2 gap-2 text-center">
        {[
          { label: "News (FinBERT)",   value: data?.news_score },
          { label: "Reddit",           value: data?.reddit_score },
        ].map((s) => (
          <div key={s.label} className="bg-surface-2 rounded-lg p-3">
            <p className="text-xs text-gray-400">{s.label}</p>
            <p className={cn("text-lg font-bold mt-1",
              (s.value ?? 0) > 0.1 ? "text-up" : (s.value ?? 0) < -0.1 ? "text-down" : "text-neutral"
            )}>
              {s.value != null ? (s.value > 0 ? "+" : "") + s.value.toFixed(2) : "—"}
            </p>
          </div>
        ))}
      </div>

      {/* Latest headlines */}
      {data?.news_articles?.slice(0, 3).map((article: any, i: number) => (
        <div key={i} className="border-t border-surface-2 pt-3">
          <a href={article.url} target="_blank" rel="noopener noreferrer"
             className="text-xs text-gray-300 hover:text-foreground line-clamp-2 leading-relaxed">
            {article.headline}
          </a>
          <p className="text-xs text-gray-500 mt-0.5">{article.source}</p>
        </div>
      ))}
    </div>
  );
}
