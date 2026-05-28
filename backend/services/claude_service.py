"""
LLM service — Ollama only (llama3.2 or any local model).
Zero paid API keys. OLLAMA_BASE_URL can be localhost or a Cloudflare Tunnel URL.
"""
import json
from typing import AsyncGenerator
import httpx
from config import settings

SYSTEM_PROMPT = """You are AlphaAI, an elite quantitative analyst and financial advisor built into a stock prediction platform.

CRITICAL RULES:
1. You ARE connected to live market data. When the user message includes a "Live Market Data" section, that data is REAL and CURRENT — use it directly in your answer.
2. NEVER say you don't have access to real-time data. You do. It is injected above every message.
3. Always cite specific numbers from the provided data (price, RSI, MACD, trend, support/resistance).
4. Keep answers concise (3-5 sentences max for simple questions, bullet points for analysis).
5. If no market data is provided, use your knowledge of technical analysis and finance generally."""


class LLMService:

    def _build_user_message(self, message: str, context: dict) -> str:
        if not context:
            return message
        lines = [f"  {k.replace('_', ' ').upper()}: {v}" for k, v in context.items()]
        ctx_block = "\n".join(lines)
        return (
            f"=== LIVE MARKET DATA (fetched right now) ===\n"
            f"{ctx_block}\n"
            f"=== END MARKET DATA ===\n\n"
            f"User question: {message}"
        )

    async def chat(self, message: str, context: dict = {}) -> str:
        url = f"{settings.ollama_base_url}/api/chat"
        payload = {
            "model": settings.ollama_model,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user",   "content": self._build_user_message(message, context)},
            ],
            "stream": False,
        }
        async with httpx.AsyncClient(timeout=120) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            return resp.json()["message"]["content"]

    async def stream_chat(
        self, message: str, context: dict = {}
    ) -> AsyncGenerator[str, None]:
        url = f"{settings.ollama_base_url}/api/chat"
        payload = {
            "model": settings.ollama_model,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user",   "content": self._build_user_message(message, context)},
            ],
            "stream": True,
        }
        async with httpx.AsyncClient(timeout=180) as client:
            async with client.stream("POST", url, json=payload) as resp:
                async for line in resp.aiter_lines():
                    if line:
                        try:
                            data  = json.loads(line)
                            chunk = data.get("message", {}).get("content", "")
                            if chunk:
                                yield chunk
                        except json.JSONDecodeError:
                            pass
