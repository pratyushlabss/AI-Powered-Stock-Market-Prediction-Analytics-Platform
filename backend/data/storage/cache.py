"""
Cache layer — tries Redis first, silently falls back to an in-process TTL dict.
This means the app works correctly with zero infrastructure (no Redis required).
"""
import json
import time
from typing import Any, Optional


# ── In-memory TTL store ───────────────────────────────────────────────────────

class _MemoryCache:
    def __init__(self):
        self._store: dict[str, tuple[Any, float]] = {}  # key → (value, expires_at)

    def get(self, key: str) -> Optional[Any]:
        entry = self._store.get(key)
        if entry is None:
            return None
        value, expires_at = entry
        if expires_at and time.time() > expires_at:
            del self._store[key]
            return None
        return value

    def set(self, key: str, value: Any, ttl: int = 300):
        self._store[key] = (value, time.time() + ttl if ttl else 0)

    def delete(self, key: str):
        self._store.pop(key, None)


# ── Try to connect to Redis (optional) ───────────────────────────────────────

def _try_redis():
    try:
        from config import settings
        if not settings.redis_url:
            return None
        import redis as redis_lib
        client = redis_lib.from_url(settings.redis_url, decode_responses=True, socket_connect_timeout=2)
        client.ping()
        return client
    except Exception:
        return None


_redis_client  = _try_redis()
_memory_store  = _MemoryCache()


# ── Unified Cache façade ──────────────────────────────────────────────────────

class Cache:

    def get(self, key: str) -> Optional[Any]:
        if _redis_client:
            try:
                val = _redis_client.get(key)
                if val is None:
                    return None
                return json.loads(val)
            except Exception:
                pass
        return _memory_store.get(key)

    def set(self, key: str, value: Any, ttl: int = 300):
        if _redis_client:
            try:
                _redis_client.set(key, json.dumps(value), ex=ttl)
                return
            except Exception:
                pass
        _memory_store.set(key, value, ttl)

    def delete(self, key: str):
        if _redis_client:
            try:
                _redis_client.delete(key)
                return
            except Exception:
                pass
        _memory_store.delete(key)

    def get_and_clear(self, key: str) -> Optional[Any]:
        val = self.get(key)
        if val is not None:
            self.delete(key)
        return val

    def append_to_list(self, key: str, item: Any, ttl: int = 300):
        existing = self.get(key) or []
        existing.append(item)
        self.set(key, existing, ttl=ttl)


cache = Cache()
