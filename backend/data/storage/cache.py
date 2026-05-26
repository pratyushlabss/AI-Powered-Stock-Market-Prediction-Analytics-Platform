import json
import redis as redis_lib
from config import settings

_redis = redis_lib.from_url(settings.redis_url, decode_responses=True)


class Cache:
    def get(self, key: str):
        val = _redis.get(key)
        if val is None:
            return None
        try:
            return json.loads(val)
        except (json.JSONDecodeError, TypeError):
            return val

    def set(self, key: str, value, ttl: int = 300):
        _redis.set(key, json.dumps(value), ex=ttl)

    def delete(self, key: str):
        _redis.delete(key)

    def get_and_clear(self, key: str):
        val = self.get(key)
        if val:
            self.delete(key)
        return val

    def append_to_list(self, key: str, item, ttl: int = 300):
        existing = self.get(key) or []
        existing.append(item)
        self.set(key, existing, ttl=ttl)


cache = Cache()
