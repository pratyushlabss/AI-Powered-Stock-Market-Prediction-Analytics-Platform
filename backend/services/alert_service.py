from data.storage.cache import cache
from api.websockets.alert_stream import broadcast_alert
import asyncio


class AlertService:
    async def check_alerts(self, ticker: str, quote: dict, indicators: dict):
        alerts = cache.get("alerts") or []
        for alert in alerts:
            if not alert.get("active") or alert.get("ticker") != ticker:
                continue
            if await self._is_triggered(alert, quote, indicators):
                notification = {
                    "alert_id": alert["id"],
                    "ticker": ticker,
                    "type": alert["alert_type"],
                    "threshold": alert.get("threshold"),
                    "current_value": self._get_value(alert["alert_type"], quote, indicators),
                    "message": self._build_message(alert, quote, indicators),
                }
                await broadcast_alert(notification)
                cache.append_to_list("triggered_alerts", notification)

    async def _is_triggered(self, alert: dict, quote: dict, indicators: dict) -> bool:
        t = alert["alert_type"]
        threshold = alert.get("threshold", 0)
        price = quote.get("price", 0)
        rsi = indicators.get("RSI_14", 50)
        volume = quote.get("volume", 0)
        avg_volume = indicators.get("avg_volume", volume)

        if t == "price_above":  return price > threshold
        if t == "price_below":  return price < threshold
        if t == "rsi_above":    return rsi > threshold
        if t == "rsi_below":    return rsi < threshold
        if t == "volume_spike": return avg_volume > 0 and volume > avg_volume * threshold
        return False

    def _get_value(self, alert_type: str, quote: dict, indicators: dict) -> float:
        if "price" in alert_type: return quote.get("price", 0)
        if "rsi"   in alert_type: return indicators.get("RSI_14", 0)
        if "volume" in alert_type: return quote.get("volume", 0)
        return 0

    def _build_message(self, alert: dict, quote: dict, indicators: dict) -> str:
        ticker = alert["ticker"]
        t = alert["alert_type"]
        val = self._get_value(t, quote, indicators)
        return f"{ticker}: {t.replace('_', ' ')} — current: {val:.2f}, threshold: {alert.get('threshold')}"
