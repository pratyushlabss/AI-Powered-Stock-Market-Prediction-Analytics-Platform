import asyncio
import httpx
from datetime import datetime
from config import settings


class NewsScraper:
    """Financial news via Finnhub. Falls back to Yahoo Finance RSS."""

    FINNHUB_BASE = "https://finnhub.io/api/v1"

    async def get_latest(self, ticker: str, limit: int = 20) -> list[dict]:
        if settings.finnhub_api_key:
            return await self._from_finnhub(ticker, limit)
        return await self._from_yf_rss(ticker, limit)

    async def _from_finnhub(self, ticker: str, limit: int) -> list[dict]:
        url = f"{self.FINNHUB_BASE}/company-news"
        now = datetime.now()
        params = {
            "symbol": ticker.replace(".NS", "").replace(".BO", ""),
            "from": (now.replace(month=max(1, now.month - 1))).strftime("%Y-%m-%d"),
            "to": now.strftime("%Y-%m-%d"),
            "token": settings.finnhub_api_key,
        }
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get(url, params=params)
                resp.raise_for_status()
                articles = resp.json()[:limit]
                return [
                    {
                        "headline": a.get("headline", ""),
                        "source": a.get("source", ""),
                        "url": a.get("url", ""),
                        "published_at": datetime.fromtimestamp(a.get("datetime", 0)).isoformat(),
                        "summary": a.get("summary", ""),
                    }
                    for a in articles
                ]
        except Exception:
            return []

    async def _from_yf_rss(self, ticker: str, limit: int) -> list[dict]:
        url = f"https://feeds.finance.yahoo.com/rss/2.0/headline?s={ticker}&region=US&lang=en-US"
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get(url)
                resp.raise_for_status()
            import xml.etree.ElementTree as ET
            root = ET.fromstring(resp.text)
            items = root.findall(".//item")[:limit]
            return [
                {
                    "headline": (item.findtext("title") or "").strip(),
                    "source": "Yahoo Finance",
                    "url": item.findtext("link") or "",
                    "published_at": item.findtext("pubDate") or "",
                    "summary": (item.findtext("description") or "").strip(),
                }
                for item in items
            ]
        except Exception:
            return []
