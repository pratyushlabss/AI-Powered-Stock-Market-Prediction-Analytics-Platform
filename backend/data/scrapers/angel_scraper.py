class AngelScraper:
    """
    Angel One SmartAPI — removed (paid service).
    All Indian market data is served via YFinanceScraper (.NS / .BO tickers).
    This stub exists so any accidental imports don't crash the process.
    """

    async def get_quote(self, ticker: str):
        raise NotImplementedError("Angel One removed — use YFinanceScraper")

    async def get_websocket_feed(self, symbols: list):
        raise NotImplementedError("Angel One removed — use YFinanceScraper")
