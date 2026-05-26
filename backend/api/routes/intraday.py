"""Intraday trading endpoints — market scan, per-ticker signals, AI analysis, position sizing."""
import asyncio
from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional, List

from data.scrapers.intraday_scraper import IntradayScraper
from services.intraday_service import IntradayService
from services.claude_service import LLMService

router   = APIRouter()
scraper  = IntradayScraper()
svc      = IntradayService()
llm      = LLMService()

# Default watchlists ──────────────────────────────────────────────────────────
_US_TICKERS = [
    "AAPL", "TSLA", "NVDA", "META", "MSFT", "AMZN",
    "GOOGL", "AMD", "SPY", "QQQ", "NFLX", "BABA",
]
_INDIA_TICKERS = [
    "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
    "WIPRO.NS", "BAJFINANCE.NS", "SBIN.NS", "TATASTEEL.NS", "MARUTI.NS",
    "ADANIENT.NS", "HINDUNILVR.NS",
]

_SEMAPHORE = asyncio.Semaphore(6)  # cap concurrent yfinance requests


# ── Schemas ──────────────────────────────────────────────────────────────────

class ScanRequest(BaseModel):
    market: str = "both"          # "india" | "usa" | "both"
    min_confidence: int = 45
    signal_filter: Optional[str] = None   # "LONG" | "SHORT" | None


class AnalyzeRequest(BaseModel):
    ticker: str
    signal: str
    entry: float
    stop_loss: float
    target: float
    rr_ratio: float
    strategy: str = "TECHNICAL"
    reasons: List[str] = []
    currency: str = "USD"


class PositionSizeRequest(BaseModel):
    capital: float
    risk_pct: float = 1.0
    entry: float
    stop_loss: float


# ── Helpers ──────────────────────────────────────────────────────────────────

async def _analyze_ticker(ticker: str) -> Optional[dict]:
    async with _SEMAPHORE:
        try:
            df = await scraper.get_intraday_candles(ticker, interval="5m", days=2)
            if df is None or len(df) < 20:
                return None
            result = svc.generate_signal(df, ticker)
            if result.get("signal") in ("INSUFFICIENT_DATA", "NEUTRAL"):
                return None
            info = scraper.get_market_info(ticker)
            return {**result, **info}
        except Exception:
            return None


# ── Routes ───────────────────────────────────────────────────────────────────

@router.get("/market-status")
async def market_status():
    """Current open/closed status + local time for India and USA markets."""
    return {
        "india": scraper.is_market_open("RELIANCE.NS"),
        "usa":   scraper.is_market_open("AAPL"),
    }


@router.post("/scan")
async def scan_market(req: ScanRequest):
    """Scan default watchlist and return top intraday opportunities."""
    tickers: list[str] = []
    if req.market in ("india", "both"):
        tickers += _INDIA_TICKERS
    if req.market in ("usa", "both"):
        tickers += _US_TICKERS

    results = await asyncio.gather(*[_analyze_ticker(t) for t in tickers])
    signals = [r for r in results if r is not None]

    if req.min_confidence:
        signals = [s for s in signals if s.get("confidence", 0) >= req.min_confidence]
    if req.signal_filter:
        signals = [s for s in signals if s.get("signal") == req.signal_filter]

    signals.sort(key=lambda x: x.get("confidence", 0), reverse=True)
    return {"opportunities": signals, "total": len(signals)}


@router.get("/signals/{ticker}")
async def ticker_signals(ticker: str):
    """Full intraday signal detail for a single ticker."""
    df = await scraper.get_intraday_candles(ticker, interval="5m", days=2)
    if df is None or df.empty:
        return {"error": "No intraday data", "ticker": ticker}

    result      = svc.generate_signal(df, ticker)
    market_info = scraper.get_market_info(ticker)
    mkt_status  = scraper.is_market_open(ticker)

    # 1-h candles for the timeline widget
    hourly_df = await scraper.get_intraday_candles(ticker, interval="1h", days=2)
    hourly = []
    if hourly_df is not None and not hourly_df.empty:
        for idx, row in hourly_df.tail(10).iterrows():
            hourly.append({
                "time":   str(idx),
                "open":   round(float(row["Open"]),   2),
                "high":   round(float(row["High"]),   2),
                "low":    round(float(row["Low"]),    2),
                "close":  round(float(row["Close"]),  2),
                "volume": int(row["Volume"]),
            })

    return {
        **result,
        **market_info,
        "market_status": mkt_status,
        "hourly_candles": hourly,
    }


@router.post("/analyze")
async def ai_analyze(req: AnalyzeRequest):
    """AI narrative analysis (3-4 bullets) for a specific trade setup — streaming."""
    sym   = req.ticker
    cur   = req.currency
    risk  = round(abs(req.entry - req.stop_loss), 2)
    rew   = round(abs(req.target - req.entry),    2)
    dir_  = "LONG" if req.signal == "LONG" else "SHORT"

    prompt = (
        f"Provide a sharp 3-4 bullet intraday analysis for this {dir_} setup on {sym}. "
        f"Entry: {cur}{req.entry}, Stop: {cur}{req.stop_loss} (risk {cur}{risk}), "
        f"Target: {cur}{req.target} (reward {cur}{rew}), R:R 1:{req.rr_ratio}. "
        f"Strategy: {req.strategy}. Key drivers: {'; '.join(req.reasons[:3])}. "
        f"Cover: (1) setup quality, (2) key risk, (3) best entry timing in this hour, "
        f"(4) one-sentence verdict. Be concise and cite numbers."
    )

    async def gen():
        async for chunk in llm.stream_chat(prompt, {}):
            yield f"data: {chunk}\n\n"

    return StreamingResponse(gen(), media_type="text/event-stream")


@router.post("/position-size")
async def position_size(req: PositionSizeRequest):
    """Kelly-based position size for the given entry/stop parameters."""
    return svc.compute_position_size(
        req.capital, req.risk_pct, req.entry, req.stop_loss
    )


@router.get("/hourly-slots")
async def hourly_slots(market: str = "both"):
    """Return structured hourly trading slots for India and USA."""
    india_slots = [
        f"{h:02d}:00–{h+1:02d}:00" for h in range(9, 15)
    ] + ["15:00–15:30"]
    us_slots = [
        f"{h:02d}:00–{h+1:02d}:00" for h in range(9, 16)
    ]
    return {
        "india": {"slots": india_slots, "open": "09:15", "close": "15:30"},
        "usa":   {"slots": us_slots,    "open": "09:30", "close": "16:00"},
    }
