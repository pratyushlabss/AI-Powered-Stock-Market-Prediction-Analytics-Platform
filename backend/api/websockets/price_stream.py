import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from data.scrapers.yfinance_scraper import YFinanceScraper

router = APIRouter()
yf = YFinanceScraper()


@router.websocket("/prices/{ticker}")
async def price_websocket(websocket: WebSocket, ticker: str, interval_seconds: int = 5):
    """Streams live price updates for a ticker every `interval_seconds` seconds."""
    await websocket.accept()
    try:
        while True:
            quote = await yf.get_quote(ticker)
            await websocket.send_text(json.dumps(quote))
            await asyncio.sleep(interval_seconds)
    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.close(code=1011, reason=str(e))
