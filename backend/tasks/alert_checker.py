"""
Celery task: check all active alerts every 30 seconds.
"""

import asyncio
from celery import Celery
from config import settings

app = Celery("alphaai", broker=settings.redis_url, backend=settings.redis_url)


@app.task(name="tasks.alert_checker.check_all_alerts")
def check_all_alerts():
    asyncio.run(_check())


async def _check():
    from data.storage.cache import cache
    from data.scrapers.yfinance_scraper import YFinanceScraper
    from data.processors.indicator_engine import IndicatorEngine
    from services.alert_service import AlertService

    alerts = cache.get("alerts") or []
    if not alerts:
        return

    tickers = list({a["ticker"] for a in alerts if a.get("active")})
    yf = YFinanceScraper()
    ie = IndicatorEngine()
    alert_svc = AlertService()

    for ticker in tickers:
        try:
            quote = await yf.get_quote(ticker)
            df = await yf.get_candles(ticker, interval="1d", period="3mo")
            if df is not None:
                df = ie.compute_all(df)
                indicators = df.iloc[-1].to_dict()
            else:
                indicators = {}
            await alert_svc.check_alerts(ticker, quote, indicators)
        except Exception:
            pass


app.conf.beat_schedule = {
    "check-alerts-every-30-seconds": {
        "task": "tasks.alert_checker.check_all_alerts",
        "schedule": 30.0,
    },
}
