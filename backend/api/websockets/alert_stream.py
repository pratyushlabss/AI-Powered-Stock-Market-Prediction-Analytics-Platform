import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from data.storage.cache import cache

router = APIRouter()
_clients: list[WebSocket] = []


@router.websocket("/alerts")
async def alert_websocket(websocket: WebSocket):
    """Push alert notifications to connected clients."""
    await websocket.accept()
    _clients.append(websocket)
    try:
        while True:
            triggered = cache.get_and_clear("triggered_alerts") or []
            for alert in triggered:
                await websocket.send_text(json.dumps(alert))
            await asyncio.sleep(2)
    except WebSocketDisconnect:
        _clients.remove(websocket)
    except Exception:
        if websocket in _clients:
            _clients.remove(websocket)


async def broadcast_alert(alert: dict):
    dead = []
    for ws in _clients:
        try:
            await ws.send_text(json.dumps(alert))
        except Exception:
            dead.append(ws)
    for ws in dead:
        _clients.remove(ws)
