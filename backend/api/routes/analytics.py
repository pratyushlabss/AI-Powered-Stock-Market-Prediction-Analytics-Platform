"""Analytics routes: sector performance, Fear & Greed, macro snapshot, Monte Carlo."""
from fastapi import APIRouter, Query
from services.analytics_service import AnalyticsService

router = APIRouter()
svc    = AnalyticsService()


@router.get("/sector-performance")
async def sector_performance():
    """Daily and 5-day % change for all 11 SPDR sector ETFs."""
    return await svc.sector_performance()


@router.get("/fear-greed")
async def fear_greed():
    """Composite Fear & Greed index (0=Extreme Fear, 100=Extreme Greed)."""
    return await svc.fear_greed_index()


@router.get("/macro-snapshot")
async def macro_snapshot():
    """Key macro instruments: indices, VIX, gold, oil, USD, BTC."""
    return await svc.macro_snapshot()


@router.get("/market-heatmap")
async def market_heatmap():
    """Daily % change for major US + India stocks grouped by sector."""
    return await svc.market_heatmap()


@router.get("/monte-carlo/{ticker}")
async def monte_carlo(
    ticker: str,
    days: int = Query(default=30, ge=5, le=252),
    sims: int = Query(default=500, ge=100, le=2000),
):
    """Monte Carlo price simulation for the given ticker."""
    return await svc.monte_carlo(ticker, days, sims)
