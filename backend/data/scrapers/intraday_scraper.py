"""Intraday data scraper using yfinance — 5-min and 1h candles for signal generation."""
import asyncio
from datetime import datetime
from zoneinfo import ZoneInfo
import pandas as pd
import yfinance as yf

_MARKET_INFO = {
    "india": {
        "timezone": "Asia/Kolkata",
        "tz_abbr": "IST",
        "open_time": "09:15",
        "close_time": "15:30",
        "exchange": "NSE/BSE",
        "country": "India",
        "currency": "INR",
    },
    "usa": {
        "timezone": "America/New_York",
        "tz_abbr": "ET",
        "open_time": "09:30",
        "close_time": "16:00",
        "exchange": "NYSE/NASDAQ",
        "country": "USA",
        "currency": "USD",
    },
}


def _mkey(ticker: str) -> str:
    return "india" if (ticker.endswith(".NS") or ticker.endswith(".BO")) else "usa"


class IntradayScraper:

    async def get_intraday_candles(
        self, ticker: str, interval: str = "5m", days: int = 2
    ) -> pd.DataFrame:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            None, self._fetch_candles, ticker, interval, days
        )

    def _fetch_candles(self, ticker: str, interval: str, days: int) -> pd.DataFrame:
        try:
            t = yf.Ticker(ticker)
            df = t.history(
                period=f"{days}d", interval=interval, prepost=False, auto_adjust=True
            )
            return df if not df.empty else pd.DataFrame()
        except Exception:
            return pd.DataFrame()

    async def get_quote(self, ticker: str) -> dict:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._fetch_quote, ticker)

    def _fetch_quote(self, ticker: str) -> dict:
        try:
            hist = yf.Ticker(ticker).history(
                period="2d", interval="1d", auto_adjust=True
            )
            if hist.empty:
                return {}
            last = hist.iloc[-1]
            prev = hist.iloc[-2] if len(hist) > 1 else last
            price = float(last["Close"])
            prev_close = float(prev["Close"])
            change_pct = ((price - prev_close) / prev_close * 100) if prev_close else 0
            return {
                "price": round(price, 2),
                "change_pct": round(change_pct, 2),
                "volume": int(last["Volume"]),
                "high": round(float(last["High"]), 2),
                "low": round(float(last["Low"]), 2),
                "open_price": round(float(last["Open"]), 2),
                "prev_close": round(prev_close, 2),
            }
        except Exception:
            return {}

    def get_market_info(self, ticker: str) -> dict:
        return dict(_MARKET_INFO[_mkey(ticker)])

    def is_market_open(self, ticker: str) -> dict:
        key = _mkey(ticker)
        info = _MARKET_INFO[key]
        tz = ZoneInfo(info["timezone"])
        now = datetime.now(tz)

        oh, om = map(int, info["open_time"].split(":"))
        ch, cm = map(int, info["close_time"].split(":"))
        market_open = now.replace(hour=oh, minute=om, second=0, microsecond=0)
        market_close = now.replace(hour=ch, minute=cm, second=0, microsecond=0)

        is_weekday = now.weekday() < 5
        is_open = is_weekday and market_open <= now <= market_close

        if is_open:
            slot_h = now.hour
            current_slot = f"{slot_h:02d}:00 – {(slot_h + 1) % 24:02d}:00"
            minutes_to_next = 60 - now.minute
        else:
            current_slot = "Market Closed"
            minutes_to_next = (
                int((market_open - now).total_seconds() / 60)
                if is_weekday and now < market_open
                else None
            )

        return {
            **info,
            "is_open": is_open,
            "local_time": now.strftime("%H:%M:%S"),
            "local_date": now.strftime("%a %d %b %Y"),
            "current_slot": current_slot,
            "minutes_to_next_slot": minutes_to_next,
        }
