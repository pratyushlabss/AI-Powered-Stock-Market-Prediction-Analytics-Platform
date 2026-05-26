from fastapi import APIRouter, Query, HTTPException
from typing import Literal
from config import settings
from data.scrapers.yfinance_scraper import YFinanceScraper
from data.scrapers.polygon_scraper import PolygonScraper
from data.scrapers.angel_scraper import AngelScraper
from data.processors.indicator_engine import IndicatorEngine

router = APIRouter()
yf_scraper = YFinanceScraper()
polygon_scraper = PolygonScraper()
angel_scraper = AngelScraper()
indicator_engine = IndicatorEngine()


@router.get("/quote/{ticker}")
async def get_quote(ticker: str):
    """Live quote — routes to correct scraper by market suffix."""
    try:
        if ticker.endswith(".NS") or ticker.endswith(".BO"):
            data = await angel_scraper.get_quote(ticker) or await yf_scraper.get_quote(ticker)
        elif settings.polygon_api_key and settings.polygon_api_key != "your_polygon_key":
            try:
                data = await polygon_scraper.get_quote(ticker)
            except Exception:
                data = await yf_scraper.get_quote(ticker)
        else:
            data = await yf_scraper.get_quote(ticker)
        return data
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/candles/{ticker}")
async def get_candles(
    ticker: str,
    interval: Literal["1m", "5m", "15m", "1h", "1d", "1wk"] = "1d",
    period: str = "1y",
):
    """OHLCV candles with all technical indicators pre-computed."""
    df = await yf_scraper.get_candles(ticker, interval=interval, period=period)
    if df is None or df.empty:
        raise HTTPException(status_code=404, detail=f"No data for {ticker}")
    df = indicator_engine.compute_all(df)
    return df.reset_index().to_dict(orient="records")


@router.get("/search")
async def search_stocks(q: str = Query(..., min_length=1)):
    """Ticker search — both US and Indian markets."""
    results = await yf_scraper.search(q)
    return results


@router.get("/market-overview")
async def market_overview():
    """Snapshot of major indices: S&P500, Nasdaq, Nifty50, Sensex."""
    indices = ["^GSPC", "^IXIC", "^NSEI", "^BSESN"]
    quotes = []
    for idx in indices:
        try:
            q = await yf_scraper.get_quote(idx)
            quotes.append(q)
        except Exception:
            pass
    return quotes


@router.get("/watchlist")
async def get_watchlist_quotes(tickers: str = Query(...)):
    """Bulk quotes for a comma-separated ticker list."""
    ticker_list = [t.strip() for t in tickers.split(",") if t.strip()]
    results = []
    for t in ticker_list:
        try:
            q = await yf_scraper.get_quote(t)
            results.append(q)
        except Exception:
            pass
    return results
