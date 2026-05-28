"""
Polygon.io scraper — DISABLED (paid API removed).
All data now sourced from yfinance (free, no key required).
This file is kept as a placeholder so git history is preserved.
"""


class PolygonScraper:
    async def get_quote(self, ticker: str) -> dict:
        raise NotImplementedError("Polygon.io removed — use YFinanceScraper")

    async def get_candles(self, *args, **kwargs):
        raise NotImplementedError("Polygon.io removed — use YFinanceScraper")
