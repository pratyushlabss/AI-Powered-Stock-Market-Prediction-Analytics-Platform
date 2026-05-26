import asyncio
from datetime import datetime
from functools import partial
from typing import Optional
import pandas as pd
import yfinance as yf


class YFinanceScraper:
    """Async wrapper around yfinance for historical OHLCV and quotes."""

    async def get_candles(
        self,
        ticker: str,
        interval: str = "1d",
        period: str = "1y",
    ) -> Optional[pd.DataFrame]:
        loop = asyncio.get_event_loop()
        fn = partial(self._fetch_candles, ticker, interval, period)
        return await loop.run_in_executor(None, fn)

    def _fetch_candles(self, ticker: str, interval: str, period: str) -> Optional[pd.DataFrame]:
        try:
            tk = yf.Ticker(ticker)
            df = tk.history(period=period, interval=interval, auto_adjust=True)
            if df.empty:
                return None
            df.index = pd.to_datetime(df.index)
            df = df[["Open", "High", "Low", "Close", "Volume"]].dropna()
            return df
        except Exception:
            return None

    async def get_quote(self, ticker: str) -> dict:
        loop = asyncio.get_event_loop()
        fn = partial(self._fetch_quote, ticker)
        return await loop.run_in_executor(None, fn)

    def _fetch_quote(self, ticker: str) -> dict:
        tk = yf.Ticker(ticker)
        info = tk.fast_info
        hist = tk.history(period="2d", interval="1d", auto_adjust=True)
        prev_close = float(hist["Close"].iloc[-2]) if len(hist) >= 2 else None
        price = float(info.last_price) if info.last_price else 0.0
        change = price - prev_close if prev_close else 0.0
        pct = (change / prev_close * 100) if prev_close else 0.0
        return {
            "ticker": ticker,
            "price": round(price, 4),
            "change": round(change, 4),
            "change_pct": round(pct, 4),
            "volume": int(info.three_month_average_volume or 0),
            "market_cap": getattr(info, "market_cap", None),
            "currency": getattr(info, "currency", "USD"),
            "timestamp": datetime.utcnow().isoformat(),
        }

    async def search(self, query: str) -> list:
        loop = asyncio.get_event_loop()
        fn = partial(self._search, query)
        return await loop.run_in_executor(None, fn)

    def _search(self, query: str) -> list:
        try:
            results = yf.Search(query, max_results=10)
            quotes = results.quotes or []
            return [
                {
                    "ticker": q.get("symbol"),
                    "name": q.get("longname") or q.get("shortname"),
                    "exchange": q.get("exchange"),
                    "type": q.get("quoteType"),
                }
                for q in quotes
                if q.get("symbol")
            ]
        except Exception:
            return []
