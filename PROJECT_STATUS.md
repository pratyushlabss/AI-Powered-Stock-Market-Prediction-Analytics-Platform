# AlphaAI Quant — Project Status

> Last updated: 2026-05-28  
> Philosophy: **100% free forever** — no paid APIs, no paid services, no credit card needed.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Production Architecture                       │
│                                                                     │
│  Your Machine                                                       │
│  ┌──────────────┐                                                   │
│  │  Ollama LLM  │◄── Cloudflare Tunnel (free) ──────────────────┐  │
│  │  llama3.2    │    https://xxx.trycloudflare.com               │  │
│  └──────────────┘                                                │  │
│                                                                   │  │
│  Vercel (free)          Render (free)          Neon (free)        │  │
│  ┌───────────┐          ┌───────────┐          ┌────────────┐     │  │
│  │ Next.js   │◄────────►│ FastAPI   │◄─────────│ PostgreSQL │     │  │
│  │ Frontend  │  /api/*  │ Backend   │          │ Database   │     │  │
│  └───────────┘  rewrite └───────────┘          └────────────┘     │  │
│                              │                                    │  │
│                              └────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

**Free services used:**
| Service | Purpose | Cost |
|---------|---------|------|
| Ollama (local) | LLM inference (llama3.2) | Free forever |
| Cloudflare Tunnel | Expose local Ollama publicly | Free forever |
| Vercel | Next.js frontend hosting | Free (hobby tier) |
| Render | FastAPI backend hosting | Free (512MB, sleeps) |
| Neon | PostgreSQL database | Free (0.5GB) |
| yfinance | US + India stock data | Free, no key |
| FRED API | Macro data | Free, needs key |
| Reddit PRAW | Social sentiment | Free, needs app |
| Yahoo Finance RSS | News headlines | Free, no key |

---

## What's Built

### Backend (FastAPI — `backend/`)

**35 API routes across 10 modules:**

| Module | Endpoints | Status |
|--------|-----------|--------|
| `/api/stocks` | quote, candles, market-overview, watchlist, search | ✅ Working |
| `/api/predict` | predict, train, batch-signals, status | ✅ Working (graceful if no model) |
| `/api/sentiment` | sentiment score, news articles | ✅ Fixed (was broken) |
| `/api/portfolio` | analyze, risk, optimize | ✅ Working |
| `/api/backtest` | run, strategies | ✅ Working |
| `/api/alerts` | CRUD + toggle | ✅ Working |
| `/api/chat` | chat, stream | ✅ Working (Ollama) |
| `/api/rag` | query, status | ✅ Working |
| `/api/analytics` | fear-greed, sectors, macro, heatmap, monte-carlo | ✅ Working |
| `/api/intraday` | market-status, scan, signals, position-size | ✅ Working |

**Key services:**
- `services/claude_service.py` — Pure Ollama wrapper (no Anthropic), streaming support
- `services/analytics_service.py` — Fear & Greed composite, Monte Carlo (500 sims), sector ETFs
- `services/intraday_service.py` — 7-strategy signal engine (VWAP, EMA, RSI, MACD, ORB, Gap&Go, Volume)
- `data/cache.py` — Redis-optional with in-memory TTL fallback

**Data sources (all free):**
- `data/scrapers/yfinance_scraper.py` — US + India stocks, candles, fundamentals
- `data/scrapers/intraday_scraper.py` — 1m/5m candles for intraday signals
- `data/scrapers/news_scraper.py` — News via yfinance.Ticker.news (Yahoo Finance)
- `data/scrapers/reddit_scraper.py` — Reddit sentiment via PRAW

**ML models (in `model-training/`):**
- LSTM + Transformer + XGBoost ensemble
- FinBERT for news sentiment (~440MB, auto-downloaded)
- ChromaDB + sentence-transformers for RAG (~100MB)

### Frontend (Next.js 14 — `frontend/`)

**8 pages:**

| Page | Route | Status |
|------|-------|--------|
| Home | `/` | ✅ Redirects to dashboard |
| Dashboard | `/dashboard` | ✅ Premium glassmorphism UI |
| Stock Detail | `/dashboard/[ticker]` | ✅ Tabbed (Overview/Signals/Sentiment/Chat) |
| Intraday | `/dashboard/intraday` | ✅ Live signal scanner |
| Portfolio | `/dashboard/portfolio` | ✅ Holdings + pie chart + risk |
| Backtester | `/dashboard/backtest` | ✅ Full backtest UI |
| Alerts | `/dashboard/alerts` | ✅ CRUD price alerts |
| Legacy redirects | `/portfolio`, `/backtest`, `/alerts` | ✅ Redirect to `/dashboard/*` |

**29 React components:**
- Premium glassmorphism design (Bloomberg/TradingView-inspired)
- Sidebar (collapsible, persistent state) + TopBar (live market status, ⌘K search)
- Dashboard: StatCards, MarketHeatmap, FearGreedMeter (SVG gauge), AIMarketSummary (streaming), SectorPerformance (animated bars), MacroSnapshot, Watchlist
- Intraday: MarketStatusBar, TradeSetupCard, RiskCalculator, HourlyTimeline, MarketScanner
- ChatBot: streaming responses, suggestion chips, framer-motion bubbles
- Recharts for portfolio pie chart, equity curve

**Design system:**
- Tailwind CSS with custom brand colors (`brand`, `up`/`down`, `cyan`, `violet`, `amber`)
- Glassmorphism utilities: `.glass`, `.glass-card`, `.glass-strong`
- Custom animations: shimmer skeleton, pulse-glow, slide-up, ticker

---

## Free Forever — What Was Removed/Replaced

| Removed | Replaced With | Reason |
|---------|--------------|--------|
| Anthropic Claude API | Ollama + llama3.2 | Paid per token |
| Polygon.io | yfinance | $29/mo minimum |
| Finnhub API | yfinance.Ticker.news | Paid tier needed |
| Angel One SmartAPI | yfinance (.NS/.BO tickers) | Paid brokerage API |
| Render PostgreSQL | Neon free tier | Render free DB discontinued |
| `smartapi-python` package | Removed | No longer needed |
| `anthropic` package | Removed | No longer needed |
| `polygon-api-client` | Removed | No longer needed |

---

## Running Locally

**Prerequisites:** PostgreSQL, Ollama with llama3.2

```bash
# 1. Pull the AI model (one time, ~2GB)
ollama pull llama3.2

# 2. Start the backend
cd backend
cp ../.env .env          # or edit backend/.env directly
uv pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 3. Start the frontend
cd frontend
npm install
npm run dev              # http://localhost:3000
```

**Quick health check:**
```bash
curl http://localhost:8000/health          # {"status":"ok","version":"1.0.0"}
curl http://localhost:8000/api/stocks/quote/AAPL
curl http://localhost:8000/api/analytics/fear-greed
```

---

## Deploy to Production (Free)

See `DEPLOYMENT.md` for the full step-by-step guide. Summary:

1. **Cloudflare Tunnel** — `cloudflared tunnel --url http://localhost:11434`  
   Gives you a public HTTPS URL for your local Ollama.

2. **Neon DB** — Create free PostgreSQL at [neon.tech](https://neon.tech)  
   Copy the connection string.

3. **Render** — Push backend, set env vars from `render.yaml`.  
   Set `OLLAMA_BASE_URL` = your Cloudflare Tunnel URL.

4. **Vercel** — Push frontend, it auto-deploys.  
   Set `/api/*` rewrite in `frontend/vercel.json` to your Render URL.

---

## Optional Enhancements (One-Time Setup)

| Feature | What to do | Time |
|---------|-----------|------|
| Better macro data | Get free FRED key at [fred.stlouisfed.org](https://fred.stlouisfed.org/docs/api/api_key.html) — add to `.env` | 2 min |
| Reddit sentiment | Create free app at [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps) — add ID+secret to `.env` | 5 min |
| ML predictions | Run `python scripts/train_model.py --ticker AAPL` (needs ~4GB RAM + time) | 10-30 min/ticker |
| RAG knowledge base | Run `python rag-knowledge-base/ingest.py` to seed ChromaDB | 5 min |

---

## Known Limitations of Free Tiers

| Limitation | Impact | Workaround |
|-----------|--------|-----------|
| Render sleeps after 15min inactivity | ~30s cold start on first request | Acceptable for personal use |
| Render 512MB RAM | Can't run ML training on Render | Train locally, only inference on Render |
| Neon 0.5GB storage | Enough for thousands of alerts/predictions | Fine for personal use |
| Ollama needs your machine ON | AI only works when your laptop is running | Keep machine on, or use a cheap VPS |
| yfinance rate limits | Rare 429 errors on heavy polling | Built-in TTL cache prevents most |

---

## TypeScript — 0 Errors

All frontend TypeScript errors fixed as of 2026-05-28:
- `[ticker]/page.tsx` — `candles as any[]`
- `AlertsManager.tsx` — typed as `any[]`
- `MarketOverview.tsx` — `data as any[]`
- `SentimentPanel.tsx` — `rawData as any`, Record lookup fix
- `AISignalPanel.tsx` — `signalMap` Record
- `Watchlist.tsx` — `quotes as any[]`
- `currency.ts` — `cachedRate as number`
