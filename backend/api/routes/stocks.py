"""Stock data routes — yfinance only, zero API keys required."""
from fastapi import APIRouter, Query, HTTPException
from typing import Literal
from data.scrapers.yfinance_scraper import YFinanceScraper
from data.processors.indicator_engine import IndicatorEngine

router = APIRouter()
yf_scraper       = YFinanceScraper()
indicator_engine = IndicatorEngine()


@router.get("/quote/{ticker}")
async def get_quote(ticker: str):
    """Live quote for any US or Indian ticker (NSE suffix .NS, BSE suffix .BO)."""
    try:
        return await yf_scraper.get_quote(ticker)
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
    """Ticker search — both US and Indian markets via yfinance."""
    return await yf_scraper.search(q)


@router.get("/market-overview")
async def market_overview():
    """Snapshot of S&P 500, Nasdaq, Nifty 50, and Sensex."""
    indices = ["^GSPC", "^IXIC", "^NSEI", "^BSESN"]
    quotes  = []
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
    results     = []
    for t in ticker_list:
        try:
            q = await yf_scraper.get_quote(t)
            results.append(q)
        except Exception:
            pass
    return results
