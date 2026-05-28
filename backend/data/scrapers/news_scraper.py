import asyncio
from datetime import datetime


class NewsScraper:
    """
    Financial news via yfinance — free, no API key.
    yfinance.Ticker.news returns headlines from Yahoo Finance.
    """

    async def get_latest(self, ticker: str, limit: int = 20) -> list[dict]:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._fetch, ticker, limit)

    def _fetch(self, ticker: str, limit: int) -> list[dict]:
        try:
            import yfinance as yf
            t     = yf.Ticker(ticker)
            items = (t.news or [])[:limit]
            results = []
            for item in items:
                c = item.get("content", {})
                results.append({
                    "headline":     c.get("title", ""),
                    "source":       (c.get("provider", {}) or {}).get("displayName", "Yahoo Finance"),
                    "url":          c.get("canonicalUrl", {}).get("url", "") if isinstance(c.get("canonicalUrl"), dict) else "",
                    "published_at": c.get("pubDate", ""),
                    "summary":      c.get("summary", "") or c.get("description", ""),
                })
            return [r for r in results if r["headline"]]
        except Exception:
            return []
