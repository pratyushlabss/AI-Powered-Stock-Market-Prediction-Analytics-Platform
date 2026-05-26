"use client";

import { useEffect, useRef } from "react";
import { createChart, ColorType, CrosshairMode } from "lightweight-charts";
import { useStockStore } from "@/store/stockStore";

interface Props {
  ticker: string;
}

export default function CandlestickChart({ ticker }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef     = useRef<ReturnType<typeof createChart> | null>(null);
  const candles      = useStockStore((s) => s.candles[ticker] ?? []);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#111827" },
        textColor: "#9CA3AF",
      },
      grid: {
        vertLines: { color: "#1F2937" },
        horzLines: { color: "#1F2937" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: "#374151" },
      timeScale: { borderColor: "#374151", timeVisible: true },
      width: containerRef.current.clientWidth,
      height: 420,
    });

    chartRef.current = chart;

    const candleSeries = chart.addCandlestickSeries({
      upColor:   "#10B981",
      downColor: "#EF4444",
      borderUpColor:   "#10B981",
      borderDownColor: "#EF4444",
      wickUpColor:   "#10B981",
      wickDownColor: "#EF4444",
    });

    if (candles.length > 0) {
      const formatted = candles
        .map((c: any) => ({
          time: (new Date(c.Date || c.index || c.timestamp).getTime() / 1000) as any,
          open:  c.Open,
          high:  c.High,
          low:   c.Low,
          close: c.Close,
        }))
        .sort((a: any, b: any) => a.time - b.time);
      candleSeries.setData(formatted);
      chart.timeScale().fitContent();
    }

    const handleResize = () => {
      if (containerRef.current) chart.applyOptions({ width: containerRef.current.clientWidth });
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, [candles]);

  return (
    <div className="bg-surface-1 rounded-xl p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-3">{ticker} — Price Chart</h3>
      <div ref={containerRef} className="chart-container" />
    </div>
  );
}
