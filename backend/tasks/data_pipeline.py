"""
Celery task: scrape OHLCV + news every minute and store in TimescaleDB.
"""

import asyncio
from celery import Celery
from config import settings

app = Celery("alphaai", broker=settings.redis_url, backend=settings.redis_url)

TRACKED_TICKERS = [
    # US
    "AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "TSLA", "META",
    # India (NSE)
    "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
]


@app.task(name="tasks.data_pipeline.scrape_prices")
def scrape_prices():
    asyncio.run(_scrape_prices())


async def _scrape_prices():
    from data.scrapers.yfinance_scraper import YFinanceScraper
    from data.storage.cache import cache

    yf = YFinanceScraper()
    for ticker in TRACKED_TICKERS:
        try:
            quote = await yf.get_quote(ticker)
            cache.set(f"quote:{ticker}", quote, ttl=120)
        except Exception:
            pass


@app.task(name="tasks.data_pipeline.scrape_news")
def scrape_news():
    asyncio.run(_scrape_news())


async def _scrape_news():
    from data.scrapers.news_scraper import NewsScraper
    from data.storage.cache import cache

    scraper = NewsScraper()
    for ticker in TRACKED_TICKERS:
        try:
            news = await scraper.get_latest(ticker, limit=5)
            cache.set(f"news:{ticker}", news, ttl=600)
        except Exception:
            pass


# ── Beat schedule ──────────────────────────────────────────────────────────────
app.conf.beat_schedule = {
    "scrape-prices-every-minute": {
        "task": "tasks.data_pipeline.scrape_prices",
        "schedule": 60.0,
    },
    "scrape-news-every-10-minutes": {
        "task": "tasks.data_pipeline.scrape_news",
        "schedule": 600.0,
    },
}
