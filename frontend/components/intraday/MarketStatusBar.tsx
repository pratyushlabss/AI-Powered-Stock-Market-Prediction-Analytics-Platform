"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface MarketState {
  is_open: boolean;
  exchange: string;
  local_time: string;
  local_date: string;
  current_slot: string;
  minutes_to_next_slot: number | null;
  tz_abbr: string;
  country: string;
}

interface StatusData {
  india: MarketState;
  usa: MarketState;
}

export default function MarketStatusBar() {
  const [data, setData] = useState<StatusData | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.intradayMarketStatus() as StatusData;
        setData(res);
      } catch {}
    };
    fetch();
    const interval = setInterval(() => {
      setTick((t) => t + 1);
      fetch();
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  if (!data) {
    return (
      <div className="bg-surface-1 rounded-xl px-5 py-3 flex gap-8 animate-pulse">
        <div className="h-4 w-48 bg-surface-2 rounded" />
        <div className="h-4 w-48 bg-surface-2 rounded" />
      </div>
    );
  }

  return (
    <div className="bg-surface-1 rounded-xl px-5 py-3 flex flex-wrap gap-6 items-center border border-surface-2">
      <MarketChip m={data.india} flag="🇮🇳" />
      <div className="w-px h-6 bg-surface-2" />
      <MarketChip m={data.usa} flag="🇺🇸" />
      <div className="ml-auto text-xs text-gray-500">
        Refreshes every 30s
      </div>
    </div>
  );
}

function MarketChip({ m, flag }: { m: MarketState; flag: string }) {
  const slotBadge = m.current_slot !== "Market Closed" ? m.current_slot : null;
  const minsLeft =
    m.minutes_to_next_slot !== null
      ? `${m.minutes_to_next_slot}m left`
      : null;

  return (
    <div className="flex items-center gap-3">
      <span className="text-lg">{flag}</span>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            {m.exchange}
          </span>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              m.is_open
                ? "bg-up/20 text-up"
                : "bg-surface-2 text-gray-400"
            }`}
          >
            {m.is_open ? "OPEN" : "CLOSED"}
          </span>
          {slotBadge && (
            <span className="text-xs bg-brand/20 text-brand px-2 py-0.5 rounded-full font-mono">
              {slotBadge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs font-mono text-gray-400">
            {m.local_time} {m.tz_abbr}
          </span>
          {minsLeft && m.is_open && (
            <span className="text-xs text-neutral font-mono">{minsLeft}</span>
          )}
          {!m.is_open && m.minutes_to_next_slot !== null && (
            <span className="text-xs text-gray-500">
              Opens in {Math.floor(m.minutes_to_next_slot / 60)}h{" "}
              {m.minutes_to_next_slot % 60}m
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
