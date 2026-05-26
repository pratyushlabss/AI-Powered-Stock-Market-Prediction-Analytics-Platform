import re
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
from services.claude_service import LLMService

router = APIRouter()
llm_svc = LLMService()

# Common ticker patterns to auto-detect in messages
_TICKER_RE = re.compile(
    r'\b([A-Z]{1,5}(?:\.NS|\.BO)?)\b'
)
_KNOWN_NAMES = {
    "apple": "AAPL", "tesla": "TSLA", "google": "GOOGL", "alphabet": "GOOGL",
    "microsoft": "MSFT", "amazon": "AMZN", "nvidia": "NVDA", "meta": "META",
    "netflix": "NFLX", "reliance": "RELIANCE.NS", "tcs": "TCS.NS",
    "infosys": "INFY.NS", "hdfc": "HDFCBANK.NS", "icici": "ICICIBANK.NS",
    "wipro": "WIPRO.NS", "bajaj": "BAJFINANCE.NS",
}


class ChatMessage(BaseModel):
    message: str
    ticker: Optional[str] = None
    include_prediction: bool = True


async def _build_context(message: str, explicit_ticker: Optional[str]) -> dict:
    """Auto-detect ticker from message text and fetch live market data."""
    from data.scrapers.yfinance_scraper import YFinanceScraper
    from data.processors.indicator_engine import IndicatorEngine

    # Determine which ticker to fetch data for
    ticker = explicit_ticker

    if not ticker:
        msg_lower = message.lower()
        for name, sym in _KNOWN_NAMES.items():
            if name in msg_lower:
                ticker = sym
                break

    if not ticker:
        # Try to extract a ticker symbol from ALL-CAPS words in the message
        for match in _TICKER_RE.finditer(message):
            candidate = match.group(1)
            # Skip common English words that look like tickers
            if candidate not in {"I", "A", "AN", "THE", "FOR", "OR", "AND",
                                  "IS", "IT", "IN", "ON", "AT", "TO", "DO",
                                  "GO", "BE", "AI", "ML", "LLM", "ETF", "IPO"}:
                ticker = candidate
                break

    if not ticker:
        return {}

    try:
        yf = YFinanceScraper()
        ie = IndicatorEngine()

        quote, df = await yf.get_quote(ticker), await yf.get_candles(ticker, interval="1d", period="6mo")
        if df is None or df.empty:
            return {"ticker": ticker, "error": "no historical data"}

        df = ie.compute_all(df)
        last = df.iloc[-1]

        # 5-day and 20-day returns
        ret_5d  = float(df["Close"].pct_change(5).iloc[-1] * 100) if len(df) > 5  else 0
        ret_20d = float(df["Close"].pct_change(20).iloc[-1] * 100) if len(df) > 20 else 0

        # Trend direction from moving averages
        close    = float(last["Close"])
        sma20    = float(last.get("SMA_20") or 0)
        sma50    = float(last.get("SMA_50") or 0)
        trend    = "UPTREND" if close > sma20 > sma50 else "DOWNTREND" if close < sma20 < sma50 else "SIDEWAYS"

        # RSI signal
        rsi      = float(last.get("RSI_14") or 50)
        rsi_sig  = "OVERBOUGHT (>70)" if rsi > 70 else "OVERSOLD (<30)" if rsi < 30 else "NEUTRAL"

        # Support / resistance
        pivot    = float(last.get("pivot") or close)
        r1       = float(last.get("r1") or close * 1.02)
        s1       = float(last.get("s1") or close * 0.98)

        return {
            "ticker":          ticker,
            "current_price":   round(close, 2),
            "change_pct_today": round(float(quote.get("change_pct") or 0), 2),
            "currency":        quote.get("currency", "USD"),
            "trend":           trend,
            "rsi_14":          round(rsi, 1),
            "rsi_signal":      rsi_sig,
            "macd":            round(float(last.get("MACD_12_26_9") or 0), 4),
            "macd_signal":     round(float(last.get("MACDs_12_26_9") or 0), 4),
            "volume":          int(last["Volume"]),
            "sma_20":          round(sma20, 2),
            "sma_50":          round(sma50, 2),
            "atr_14":          round(float(last.get("ATRr_14") or 0), 2),
            "5d_return_pct":   round(ret_5d, 2),
            "20d_return_pct":  round(ret_20d, 2),
            "pivot":           round(pivot, 2),
            "resistance_1":    round(r1, 2),
            "support_1":       round(s1, 2),
        }
    except Exception:
        return {"ticker": ticker}


@router.post("/stream")
async def chat_stream(msg: ChatMessage):
    """Streaming chat with auto-injected live market data."""
    context = await _build_context(msg.message, msg.ticker)

    async def generate():
        async for chunk in llm_svc.stream_chat(msg.message, context):
            yield f"data: {chunk}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


@router.post("/")
async def chat(msg: ChatMessage):
    """Non-streaming chat with auto-injected live market data."""
    context = await _build_context(msg.message, msg.ticker)
    response = await llm_svc.chat(msg.message, context)
    return {"response": response}
