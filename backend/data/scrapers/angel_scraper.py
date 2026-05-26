import asyncio
import pyotp
from datetime import datetime
from typing import Optional
from config import settings


class AngelScraper:
    """
    Angel One SmartAPI scraper for live NSE/BSE data.
    Falls back to yfinance if credentials are not configured.
    """

    def __init__(self):
        self._api = None
        self._authenticated = False

    def _get_api(self):
        if self._api is not None:
            return self._api
        if not settings.angel_api_key or not settings.angel_client_id:
            return None
        try:
            from SmartApi import SmartConnect
            api = SmartConnect(api_key=settings.angel_api_key)
            totp = pyotp.TOTP(settings.angel_totp_secret).now() if settings.angel_totp_secret else ""
            data = api.generateSession(settings.angel_client_id, settings.angel_password, totp)
            if data["status"]:
                self._api = api
                self._authenticated = True
                return api
        except Exception:
            pass
        return None

    async def get_quote(self, ticker: str) -> Optional[dict]:
        """Get live quote. ticker can be 'RELIANCE.NS' or plain 'RELIANCE'."""
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._fetch_quote, ticker)

    def _fetch_quote(self, ticker: str) -> Optional[dict]:
        # Strip exchange suffix for Angel One symbol lookup
        symbol = ticker.replace(".NS", "").replace(".BO", "").upper()
        api = self._get_api()
        if api is None:
            return None  # caller falls back to yfinance
        try:
            ltp_data = api.ltpData("NSE", symbol, "")
            ltp = ltp_data["data"]["ltp"]
            return {
                "ticker": ticker,
                "price": float(ltp),
                "change": None,
                "change_pct": None,
                "currency": "INR",
                "source": "angel_one",
                "timestamp": datetime.utcnow().isoformat(),
            }
        except Exception:
            return None

    async def get_websocket_feed(self, symbols: list[str]):
        """
        Subscribe to Angel One SmartWebSocket for real-time feed.
        Yields price dicts as they arrive.
        Usage: async for tick in angel.get_websocket_feed([...]): ...
        """
        api = self._get_api()
        if api is None:
            return

        from SmartApi.SmartWebSocket import SmartWebSocket

        feed_token = api.getfeedToken()
        client_code = settings.angel_client_id

        token_list = [{"exchangeType": 1, "tokens": symbols}]

        sws = SmartWebSocket(feed_token, client_code)

        queue: asyncio.Queue = asyncio.Queue()

        def on_data(wsapp, message):
            asyncio.get_event_loop().call_soon_threadsafe(queue.put_nowait, message)

        sws.on_data = on_data
        sws.on_open = lambda ws: sws.subscribe("abc123", 1, token_list)

        loop = asyncio.get_event_loop()
        loop.run_in_executor(None, sws.connect)

        while True:
            msg = await queue.get()
            yield msg
