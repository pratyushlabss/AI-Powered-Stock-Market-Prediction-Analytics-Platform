from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # ── LLM (Ollama — always free) ─────────────────────────────────────────
    # For local dev: OLLAMA_BASE_URL=http://localhost:11434
    # For production: set to your Cloudflare Tunnel URL
    ollama_base_url: str = "http://localhost:11434"
    ollama_model:    str = "llama3.2"

    # ── Free data sources ──────────────────────────────────────────────────
    # yfinance: no key needed
    # FRED (macroeconomic data) — free at fred.stlouisfed.org/docs/api/api_key.html
    fred_api_key: str = ""

    # Reddit PRAW — free app at reddit.com/prefs/apps
    reddit_client_id:     str = ""
    reddit_client_secret: str = ""
    reddit_user_agent:    str = "AlphaAIQuant/1.0"

    # ── Database ───────────────────────────────────────────────────────────
    # Local dev:   postgresql+asyncpg://user:@localhost:5432/alphaai
    # Production:  postgresql+asyncpg://...@ep-xyz.neon.tech/alphaai?ssl=require
    database_url: str = "postgresql+asyncpg://alphaai:password@localhost:5432/alphaai"

    # Redis — OPTIONAL. Leave empty to use built-in memory cache.
    # Upstash free tier: rediss://default:...@...upstash.io:6379
    redis_url: str = ""

    # ── App ────────────────────────────────────────────────────────────────
    secret_key:   str       = "change-me-in-production"
    environment:  str       = "development"
    cors_origins: List[str] = ["http://localhost:3000"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
