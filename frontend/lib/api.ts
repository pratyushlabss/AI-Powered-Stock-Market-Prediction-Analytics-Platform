const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  // ── Stocks ──────────────────────────────────────────────────────────────────
  getQuote:          (ticker: string) =>
    request(`/api/stocks/quote/${ticker}`),

  getCandles:        (ticker: string, interval = "1d", period = "1y") =>
    request(`/api/stocks/candles/${ticker}?interval=${interval}&period=${period}`),

  getMarketOverview: () =>
    request(`/api/stocks/market-overview`),

  getWatchlistQuotes: (tickers: string[]) =>
    request(`/api/stocks/watchlist?tickers=${tickers.join(",")}`),

  searchStocks:      (q: string) =>
    request(`/api/stocks/search?q=${encodeURIComponent(q)}`),

  // ── Predictions ─────────────────────────────────────────────────────────────
  predict:           (ticker: string, horizon = "1d") =>
    request("/api/predict/", {
      method: "POST",
      body: JSON.stringify({ ticker, horizon }),
    }),

  trainModel:        (ticker: string) =>
    request(`/api/predict/train?ticker=${ticker}`, { method: "POST" }),

  getBatchSignals:   (tickers: string[]) =>
    request(`/api/predict/signals/batch?tickers=${tickers.join(",")}`),

  // ── Sentiment ───────────────────────────────────────────────────────────────
  getSentiment:      (ticker: string) =>
    request(`/api/sentiment/${ticker}`),

  getNews:           (ticker: string) =>
    request(`/api/sentiment/${ticker}/news`),

  // ── Portfolio ───────────────────────────────────────────────────────────────
  analyzePortfolio:  (holdings: any[]) =>
    request("/api/portfolio/analyze", {
      method: "POST",
      body: JSON.stringify({ holdings }),
    }),

  portfolioRisk:     (holdings: any[]) =>
    request("/api/portfolio/risk", {
      method: "POST",
      body: JSON.stringify({ holdings }),
    }),

  optimizePortfolio: (holdings: any[]) =>
    request("/api/portfolio/optimize", {
      method: "POST",
      body: JSON.stringify({ holdings }),
    }),

  // ── Backtest ─────────────────────────────────────────────────────────────────
  backtest:          (params: any) =>
    request("/api/backtest/run", {
      method: "POST",
      body: JSON.stringify(params),
    }),

  // ── Alerts ───────────────────────────────────────────────────────────────────
  getAlerts:         () => request("/api/alerts/"),
  createAlert:       (alert: any) =>
    request("/api/alerts/", { method: "POST", body: JSON.stringify(alert) }),
  deleteAlert:       (id: number) =>
    request(`/api/alerts/${id}`, { method: "DELETE" }),
  toggleAlert:       (id: number) =>
    request(`/api/alerts/${id}/toggle`, { method: "PATCH" }),

  // ── RAG ──────────────────────────────────────────────────────────────────────
  ragQuery:          (question: string, ticker?: string, market_data?: any, ml_prediction?: any) =>
    request("/api/rag/query", {
      method: "POST",
      body: JSON.stringify({ question, ticker, market_data, ml_prediction }),
    }),

  // ── Analytics ────────────────────────────────────────────────────────────────
  analyticsFeardGreed:      () => request("/api/analytics/fear-greed"),
  analyticsSectors:         () => request("/api/analytics/sector-performance"),
  analyticsMacro:           () => request("/api/analytics/macro-snapshot"),
  analyticsHeatmap:         () => request("/api/analytics/market-heatmap"),
  analyticsMonteCarlo:      (ticker: string, days = 30, sims = 500) =>
    request(`/api/analytics/monte-carlo/${ticker}?days=${days}&sims=${sims}`),

  // ── Intraday ─────────────────────────────────────────────────────────────────
  intradayMarketStatus: () =>
    request("/api/intraday/market-status"),

  intradayScan: (market = "both", min_confidence = 45, signal_filter?: string) =>
    request("/api/intraday/scan", {
      method: "POST",
      body: JSON.stringify({ market, min_confidence, signal_filter }),
    }),

  intradaySignals: (ticker: string) =>
    request(`/api/intraday/signals/${ticker}`),

  intradayPositionSize: (capital: number, risk_pct: number, entry: number, stop_loss: number) =>
    request("/api/intraday/position-size", {
      method: "POST",
      body: JSON.stringify({ capital, risk_pct, entry, stop_loss }),
    }),
};
