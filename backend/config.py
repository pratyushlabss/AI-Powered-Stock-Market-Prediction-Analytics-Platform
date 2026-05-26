from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # LLM
    use_ollama: bool = True
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"
    anthropic_api_key: str = ""
    claude_model: str = "claude-sonnet-4-6"

    # US data
    polygon_api_key: str = ""
    finnhub_api_key: str = ""

    # Indian data
    angel_api_key: str = ""
    angel_client_id: str = ""
    angel_password: str = ""
    angel_totp_secret: str = ""

    # Macro
    fred_api_key: str = ""

    # Social
    reddit_client_id: str = ""
    reddit_client_secret: str = ""
    reddit_user_agent: str = "AlphaAIQuant/1.0"

    # DB
    database_url: str = "postgresql+asyncpg://alphaai:password@localhost:5432/alphaai"
    redis_url: str = "redis://localhost:6379/0"

    # App
    secret_key: str = "change-me"
    environment: str = "development"
    cors_origins: List[str] = ["http://localhost:3000"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
