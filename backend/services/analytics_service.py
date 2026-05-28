"""
Analytics service: Fear & Greed Index, sector heatmap, macro snapshot, Monte Carlo.
All computations use yfinance — zero paid APIs.
"""
import asyncio
import numpy as np
import pandas as pd
from typing import Optional
import yfinance as yf

# ── Sector ETF mapping ────────────────────────────────────────────────────────
SECTOR_ETFS = {
    "Technology":   "XLK",
    "Finance":      "XLF",
    "Healthcare":   "XLV",
    "Energy":       "XLE",
    "Consumer Disc":"XLY",
    "Consumer Stap":"XLP",
    "Industrials":  "XLI",
    "Materials":    "XLB",
    "Utilities":    "XLU",
    "Real Estate":  "XLRE",
    "Comm. Services":"XLC",
}

# ── Heatmap universe ──────────────────────────────────────────────────────────
HEATMAP_STOCKS = {
    "Technology":   ["AAPL", "MSFT", "NVDA", "GOOGL", "META", "AMD"],
    "Finance":      ["JPM", "BAC", "GS", "V", "MA"],
    "Healthcare":   ["JNJ", "PFE", "UNH", "ABBV"],
    "Energy":       ["XOM", "CVX", "COP", "SLB"],
    "Consumer":     ["AMZN", "TSLA", "HD", "WMT"],
    "India":        ["RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS"],
}

# ── Macro instruments ─────────────────────────────────────────────────────────
MACRO_TICKERS = {
    "S&P 500":     "^GSPC",
    "Nasdaq":      "^IXIC",
    "Nifty 50":    "^NSEI",
    "VIX":         "^VIX",
    "10Y Yield":   "^TNX",
    "Gold":        "GLD",
    "Oil (WTI)":   "USO",
    "DXY (USD)":   "UUP",
    "BTC-USD":     "BTC-USD",
}


class AnalyticsService:

    async def sector_performance(self) -> list[dict]:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._sector_perf_sync)

    def _sector_perf_sync(self) -> list[dict]:
        tickers = list(SECTOR_ETFS.values())
        names   = list(SECTOR_ETFS.keys())
        try:
            data = yf.download(tickers, period="5d", interval="1d",
                               auto_adjust=True, progress=False, threads=True)
            closes = data["Close"] if "Close" in data else data
            results = []
            for name, tkr in SECTOR_ETFS.items():
                try:
                    col = closes[tkr].dropna()
                    if len(col) < 2:
                        continue
                    pct_1d  = float((col.iloc[-1] - col.iloc[-2]) / col.iloc[-2] * 100)
                    pct_5d  = float((col.iloc[-1] - col.iloc[0])  / col.iloc[0]  * 100)
                    results.append({
                        "sector":    name,
                        "ticker":    tkr,
                        "pct_1d":    round(pct_1d, 2),
                        "pct_5d":    round(pct_5d, 2),
                        "price":     round(float(col.iloc[-1]), 2),
                    })
                except Exception:
                    pass
            results.sort(key=lambda x: x["pct_1d"], reverse=True)
            return results
        except Exception:
            return []

    async def fear_greed_index(self) -> dict:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._fear_greed_sync)

    def _fear_greed_sync(self) -> dict:
        try:
            spy  = yf.Ticker("^GSPC").history(period="200d", interval="1d", auto_adjust=True)
            vix  = yf.Ticker("^VIX").history(period="5d",   interval="1d", auto_adjust=True)
            if spy.empty or vix.empty:
                return self._neutral_fg()

            spy_close = spy["Close"]
            vix_now   = float(vix["Close"].iloc[-1])

            # Component 1: Market momentum — SPY vs 125-day MA (25 pts)
            ma125 = spy_close.rolling(125).mean().iloc[-1]
            price = spy_close.iloc[-1]
            above_pct = (price - ma125) / ma125 * 100
            momentum = max(0, min(100, 50 + above_pct * 4))

            # Component 2: VIX inverse (25 pts) — VIX 12 = 100, VIX 40 = 0
            vix_score = max(0, min(100, 100 - (vix_now - 12) * (100 / 28)))

            # Component 3: RSI of SPY (25 pts)
            delta = spy_close.diff()
            gain  = delta.clip(lower=0).rolling(14).mean()
            loss  = (-delta.clip(upper=0)).rolling(14).mean()
            rsi   = float(100 - 100 / (1 + gain.iloc[-1] / (loss.iloc[-1] or 1e-9)))
            rsi_score = rsi

            # Component 4: 20-day return (25 pts)
            ret_20 = float((spy_close.iloc[-1] - spy_close.iloc[-21]) / spy_close.iloc[-21] * 100) if len(spy_close) > 21 else 0
            ret_score = max(0, min(100, 50 + ret_20 * 3))

            composite = round(
                0.25 * momentum + 0.25 * vix_score + 0.25 * rsi_score + 0.25 * ret_score
            )
            label = (
                "Extreme Fear" if composite < 25 else
                "Fear"         if composite < 45 else
                "Neutral"      if composite < 55 else
                "Greed"        if composite < 75 else
                "Extreme Greed"
            )
            return {
                "score":  composite,
                "label":  label,
                "components": {
                    "momentum":  round(momentum, 1),
                    "volatility": round(vix_score, 1),
                    "rsi":       round(rsi_score, 1),
                    "returns":   round(ret_score, 1),
                },
                "vix": round(vix_now, 2),
            }
        except Exception:
            return self._neutral_fg()

    def _neutral_fg(self) -> dict:
        return {"score": 50, "label": "Neutral", "components": {}, "vix": 20.0}

    async def macro_snapshot(self) -> list[dict]:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._macro_sync)

    def _macro_sync(self) -> list[dict]:
        results = []
        for name, tkr in MACRO_TICKERS.items():
            try:
                hist = yf.Ticker(tkr).history(period="5d", interval="1d", auto_adjust=True)
                if hist.empty or len(hist) < 2:
                    continue
                price     = float(hist["Close"].iloc[-1])
                prev      = float(hist["Close"].iloc[-2])
                change    = (price - prev) / prev * 100
                change_5d = (price - float(hist["Close"].iloc[0])) / float(hist["Close"].iloc[0]) * 100
                results.append({
                    "name":      name,
                    "ticker":    tkr,
                    "price":     round(price, 2),
                    "change":    round(change, 2),
                    "change_5d": round(change_5d, 2),
                })
            except Exception:
                pass
        return results

    async def market_heatmap(self) -> list[dict]:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._heatmap_sync)

    def _heatmap_sync(self) -> list[dict]:
        all_tickers  = [t for group in HEATMAP_STOCKS.values() for t in group]
        ticker_group = {t: g for g, tickers in HEATMAP_STOCKS.items() for t in tickers}
        try:
            data   = yf.download(all_tickers, period="3d", interval="1d",
                                  auto_adjust=True, progress=False, threads=True)
            closes = data["Close"] if "Close" in data else data
            result = []
            for tkr in all_tickers:
                try:
                    col = closes[tkr].dropna()
                    if len(col) < 2:
                        continue
                    pct = float((col.iloc[-1] - col.iloc[-2]) / col.iloc[-2] * 100)
                    result.append({
                        "ticker":  tkr,
                        "sector":  ticker_group.get(tkr, "Other"),
                        "pct":     round(pct, 2),
                        "price":   round(float(col.iloc[-1]), 2),
                    })
                except Exception:
                    pass
            return result
        except Exception:
            return []

    async def monte_carlo(self, ticker: str, days: int = 30, sims: int = 500) -> dict:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._monte_carlo_sync, ticker, days, sims)

    def _monte_carlo_sync(self, ticker: str, days: int, sims: int) -> dict:
        try:
            hist    = yf.Ticker(ticker).history(period="1y", interval="1d", auto_adjust=True)
            returns = hist["Close"].pct_change().dropna()
            mu      = float(returns.mean())
            sigma   = float(returns.std())
            s0      = float(hist["Close"].iloc[-1])

            rng      = np.random.default_rng(42)
            rand     = rng.normal(mu, sigma, (sims, days))
            paths    = s0 * np.cumprod(1 + rand, axis=1)

            p5, p25, p50, p75, p95 = [
                np.percentile(paths, q, axis=0).tolist()
                for q in (5, 25, 50, 75, 95)
            ]

            final   = paths[:, -1]
            var_95  = float(s0 - np.percentile(final, 5))
            cagr    = float((np.median(final) / s0) ** (252 / days) - 1) * 100

            return {
                "ticker":   ticker,
                "start":    round(s0, 2),
                "days":     days,
                "sims":     sims,
                "bands":    {"p5": p5, "p25": p25, "p50": p50, "p75": p75, "p95": p95},
                "var_95":   round(var_95, 2),
                "median_end": round(float(np.median(final)), 2),
                "expected_return_pct": round(cagr, 2),
            }
        except Exception as e:
            return {"error": str(e)}
