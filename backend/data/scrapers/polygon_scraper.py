import asyncio
from datetime import datetime, timedelta
from functools import partial
from typing import Optional
import pandas as pd
from polygon import RESTClient
from config import settings


class PolygonScraper:
    """US stock data via Polygon.io REST API."""

    def __init__(self):
        self._client: Optional[RESTClient] = None

    def _get_client(self) -> RESTClient:
        if self._client is None:
            self._client = RESTClient(api_key=settings.polygon_api_key)
        return self._client

    async def get_quote(self, ticker: str) -> dict:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, partial(self._fetch_quote, ticker))

    def _fetch_quote(self, ticker: str) -> dict:
        client = self._get_client()
        snap = client.get_snapshot_ticker("stocks", ticker)
        day = snap.day
        prev = snap.prev_day
        price = day.close if day else 0.0
        prev_close = prev.close if prev else price
        change = price - prev_close
        pct = (change / prev_close * 100) if prev_close else 0.0
        return {
            "ticker": ticker,
            "price": round(price, 4),
            "change": round(change, 4),
            "change_pct": round(pct, 4),
            "volume": day.volume if day else 0,
            "currency": "USD",
            "timestamp": datetime.utcnow().isoformat(),
        }

    async def get_candles(
        self,
        ticker: str,
        multiplier: int = 1,
        timespan: str = "day",
        days_back: int = 365,
    ) -> Optional[pd.DataFrame]:
        loop = asyncio.get_event_loop()
        end = datetime.now().strftime("%Y-%m-%d")
        start = (datetime.now() - timedelta(days=days_back)).strftime("%Y-%m-%d")
        fn = partial(self._fetch_candles, ticker, multiplier, timespan, start, end)
        return await loop.run_in_executor(None, fn)

    def _fetch_candles(self, ticker, multiplier, timespan, start, end) -> Optional[pd.DataFrame]:
        try:
            client = self._get_client()
            bars = client.list_aggs(
                ticker, multiplier, timespan, start, end, limit=50000
            )
            records = []
            for bar in bars:
                records.append({
                    "Date":   datetime.fromtimestamp(bar.timestamp / 1000),
                    "Open":   bar.open,
                    "High":   bar.high,
                    "Low":    bar.low,
                    "Close":  bar.close,
                    "Volume": bar.volume,
                })
            if not records:
                return None
            df = pd.DataFrame(records).set_index("Date")
            return df
        except Exception:
            return None
