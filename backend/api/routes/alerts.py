from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Literal, Optional, List
from data.storage.cache import cache

router = APIRouter()


class AlertCreate(BaseModel):
    ticker: str
    alert_type: Literal["price_above", "price_below", "rsi_above", "rsi_below", "signal_change", "volume_spike"]
    threshold: Optional[float] = None
    notify_via: Literal["websocket", "email"] = "websocket"


@router.get("/")
async def list_alerts():
    alerts = cache.get("alerts") or []
    return alerts


@router.post("/")
async def create_alert(alert: AlertCreate):
    alerts = cache.get("alerts") or []
    new_alert = {**alert.dict(), "id": len(alerts) + 1, "active": True}
    alerts.append(new_alert)
    cache.set("alerts", alerts)
    return new_alert


@router.delete("/{alert_id}")
async def delete_alert(alert_id: int):
    alerts = cache.get("alerts") or []
    alerts = [a for a in alerts if a["id"] != alert_id]
    cache.set("alerts", alerts)
    return {"deleted": alert_id}


@router.patch("/{alert_id}/toggle")
async def toggle_alert(alert_id: int):
    alerts = cache.get("alerts") or []
    for a in alerts:
        if a["id"] == alert_id:
            a["active"] = not a["active"]
            break
    cache.set("alerts", alerts)
    return {"alert_id": alert_id, "active": next((a["active"] for a in alerts if a["id"] == alert_id), None)}
