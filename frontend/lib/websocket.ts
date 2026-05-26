"use client";

import { useEffect, useRef } from "react";
import { useStockStore } from "@/store/stockStore";
import { useAlertStore } from "@/store/alertStore";

const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

export function usePriceStream(ticker: string | null) {
  const wsRef    = useRef<WebSocket | null>(null);
  const setQuote = useStockStore((s) => s.setQuote);

  useEffect(() => {
    if (!ticker) return;
    const ws = new WebSocket(`${WS_BASE}/ws/prices/${ticker}`);
    wsRef.current = ws;

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        setQuote(ticker, data);
      } catch {}
    };

    return () => ws.close();
  }, [ticker, setQuote]);
}

export function useAlertStream() {
  const wsRef          = useRef<WebSocket | null>(null);
  const addNotification = useAlertStore((s) => s.addNotification);
  const setWsConnected  = useAlertStore((s) => s.setWsConnected);

  useEffect(() => {
    const ws = new WebSocket(`${WS_BASE}/ws/alerts`);
    wsRef.current = ws;

    ws.onopen  = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);

    ws.onmessage = (e) => {
      try {
        const alert = JSON.parse(e.data);
        addNotification({
          id:      String(alert.alert_id),
          ticker:  alert.ticker,
          message: alert.message,
          ts:      new Date().toISOString(),
        });
      } catch {}
    };

    return () => ws.close();
  }, [addNotification, setWsConnected]);
}
