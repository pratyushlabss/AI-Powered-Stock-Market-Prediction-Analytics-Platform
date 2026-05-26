"""
LLM abstraction: Ollama locally (llama3.1) → Claude Sonnet in production.
Switch by setting USE_OLLAMA=false in .env.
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
    async def chat(self, message: str, context: dict = {}) -> str:
        if settings.use_ollama:
            return await self._ollama_chat(message, context)
        return await self._claude_chat(message, context)

    async def stream_chat(self, message: str, context: dict = {}) -> AsyncGenerator[str, None]:
        if settings.use_ollama:
            async for chunk in self._ollama_stream(message, context):
                yield chunk
        else:
            async for chunk in self._claude_stream(message, context):
                yield chunk

    def _build_user_message(self, message: str, context: dict) -> str:
        if not context:
            return message
        lines = []
        for k, v in context.items():
            label = k.replace("_", " ").upper()
            lines.append(f"  {label}: {v}")
        ctx_block = "\n".join(lines)
        return (
            f"=== LIVE MARKET DATA (fetched right now) ===\n"
            f"{ctx_block}\n"
            f"=== END MARKET DATA ===\n\n"
            f"User question: {message}"
        )

    # ── Ollama ──────────────────────────────────────────────────────────────────

    async def _ollama_chat(self, message: str, context: dict) -> str:
        url = f"{settings.ollama_base_url}/api/chat"
        payload = {
            "model": settings.ollama_model,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": self._build_user_message(message, context)},
            ],
            "stream": False,
        }
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            return resp.json()["message"]["content"]

    async def _ollama_stream(self, message: str, context: dict) -> AsyncGenerator[str, None]:
        url = f"{settings.ollama_base_url}/api/chat"
        payload = {
            "model": settings.ollama_model,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": self._build_user_message(message, context)},
            ],
            "stream": True,
        }
        async with httpx.AsyncClient(timeout=120) as client:
            async with client.stream("POST", url, json=payload) as resp:
                async for line in resp.aiter_lines():
                    if line:
                        try:
                            data = json.loads(line)
                            chunk = data.get("message", {}).get("content", "")
                            if chunk:
                                yield chunk
                        except json.JSONDecodeError:
                            pass

    # ── Claude ──────────────────────────────────────────────────────────────────

    async def _claude_chat(self, message: str, context: dict) -> str:
        import anthropic
        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        msg = await client.messages.create(
            model=settings.claude_model,
            max_tokens=1024,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": self._build_user_message(message, context)}],
        )
        return msg.content[0].text

    async def _claude_stream(self, message: str, context: dict) -> AsyncGenerator[str, None]:
        import anthropic
        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        async with client.messages.stream(
            model=settings.claude_model,
            max_tokens=1024,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": self._build_user_message(message, context)}],
        ) as stream:
            async for text in stream.text_stream:
                yield text
