# AlphaAI — Free Production Deployment

**Total cost: $0 forever.**
All AI inference runs on your Mac. All hosting is on free tiers.

---

## Architecture

```
Browser
  │
  ▼
Vercel (Frontend — Next.js)          ← free forever
  │  NEXT_PUBLIC_API_URL
  ▼
Render (Backend — FastAPI)           ← free tier, 750h/month
  │  OLLAMA_BASE_URL
  ▼
Cloudflare Tunnel                    ← free forever, no bandwidth limit
  │
  ▼
Your Mac M4 (Ollama + llama3.2)      ← local inference, always free
  │
  ├── yfinance      (US + India data, no key)
  ├── FRED          (macro data, free key)
  └── Reddit PRAW   (sentiment, free app)

Database: Neon PostgreSQL            ← free tier, 0.5 GB, never sleeps
Cache:    In-memory dict             ← built in, no Redis needed
```

---

## Prerequisites (already done on your Mac)

- [x] Homebrew installed
- [x] Python 3.12 + uv
- [x] Node.js + npm
- [x] Ollama running with llama3.2
- [x] PostgreSQL running locally
- [x] Project working on localhost

---

## Step 1 — Install Cloudflare Tunnel

Cloudflare Tunnel exposes your local Ollama to the internet for free
with no bandwidth limits and a permanent URL.

```bash
# Install cloudflared
brew install cloudflare/cloudflare/cloudflared

# Authenticate (opens browser, log in to free Cloudflare account)
cloudflared tunnel login

# Create a named tunnel (do this once)
cloudflared tunnel create alphaai

# Route the tunnel to your Ollama port
cloudflared tunnel route dns alphaai ollama.yourdomain.com
```

> **No custom domain?** Use the quick tunnel (temporary URL, good for testing):
> ```bash
> cloudflared tunnel --url http://localhost:11434
> # Prints: https://random-words.trycloudflare.com
> ```

### Start the tunnel (run this whenever your Mac is on)

```bash
# Named tunnel (permanent URL):
cloudflared tunnel run alphaai

# Or as a background service that auto-starts on login:
brew services start cloudflare/cloudflare/cloudflared
```

Write down your tunnel URL — you'll need it in step 3 and 4.

---

## Step 2 — Set Up Neon Database (free PostgreSQL)

1. Go to **https://neon.tech** → Sign up free
2. Create a project called `alphaai`
3. Copy the connection string:
   ```
   postgresql://user:password@ep-xxx-yyy.us-east-2.aws.neon.tech/alphaai?sslmode=require
   ```
4. Convert it for asyncpg (replace `postgresql://` with `postgresql+asyncpg://`):
   ```
   postgresql+asyncpg://user:password@ep-xxx.neon.tech/alphaai?ssl=require
   ```

---

## Step 3 — Deploy Backend to Render

1. Push this repo to GitHub:
   ```bash
   git init
   git add .
   git commit -m "initial commit"
   gh repo create alphaai-quant --private
   git push -u origin main
   ```

2. Go to **https://render.com** → New → Web Service → Connect your GitHub repo

3. Render will detect `render.yaml` automatically. Fill in these env vars in the dashboard:

   | Variable | Value |
   |----------|-------|
   | `OLLAMA_BASE_URL` | `https://your-tunnel-url.trycloudflare.com` |
   | `DATABASE_URL` | Your Neon connection string (asyncpg format) |
   | `CORS_ORIGINS` | `["https://your-app.vercel.app"]` (fill after step 4) |

4. Click **Deploy**. First deploy takes ~5 minutes.
   Your backend URL: `https://alphaai-backend.onrender.com`

> **Note on free tier sleep:** Render free tier sleeps after 15 min of inactivity
> (cold start ~30s). Upgrade to Starter ($7/mo) to disable sleep.

---

## Step 4 — Deploy Frontend to Vercel

1. Edit `frontend/vercel.json` — replace the rewrite destination:
   ```json
   "destination": "https://alphaai-backend.onrender.com/api/:path*"
   ```

2. Edit `frontend/.env.production` (create if not exists):
   ```
   NEXT_PUBLIC_API_URL=https://alphaai-backend.onrender.com
   NEXT_PUBLIC_WS_URL=wss://alphaai-backend.onrender.com
   ```

3. Deploy:
   ```bash
   # Install Vercel CLI
   npm install -g vercel

   cd frontend
   vercel --prod
   ```
   Or connect GitHub to Vercel dashboard for auto-deploys on every push.

4. Copy your Vercel URL (e.g. `https://alphaai.vercel.app`) and update
   `CORS_ORIGINS` in your Render environment variables.

---

## Step 5 — Run Everything

### Every time you want AI features to work:

```bash
# Terminal 1: Start Ollama (if not already running)
ollama serve

# Terminal 2: Expose Ollama via Cloudflare Tunnel
cloudflared tunnel run alphaai
# (or: brew services start cloudflare/cloudflare/cloudflared)
```

That's it. Vercel frontend → Render backend → Cloudflare Tunnel → local Ollama.

---

## Alternative: All-Local (Simplest Setup)

If you don't want Render, run everything on your Mac and expose the whole
backend via Cloudflare Tunnel:

```bash
# Terminal 1: Ollama
ollama serve

# Terminal 2: Backend
cd backend && venv/bin/uvicorn main:app --port 8000 --reload

# Terminal 3: Expose backend (not Ollama) via tunnel
cloudflared tunnel --url http://localhost:8000
# Prints: https://random-words.trycloudflare.com

# Terminal 4: Frontend (Vercel still hosts this for free)
# Set NEXT_PUBLIC_API_URL=https://random-words.trycloudflare.com in Vercel env vars
```

Downside: your Mac must be on for the app to respond.

---

## Environment Variable Reference

### Backend (.env or Render dashboard)

| Variable | Required | Example |
|----------|----------|---------|
| `OLLAMA_BASE_URL` | Yes | `http://localhost:11434` or tunnel URL |
| `OLLAMA_MODEL` | Yes | `llama3.2` |
| `DATABASE_URL` | Yes | `postgresql+asyncpg://...` |
| `REDIS_URL` | No | Leave empty — uses memory cache |
| `SECRET_KEY` | Yes | Random string (Render auto-generates) |
| `CORS_ORIGINS` | Yes | `["https://your-app.vercel.app"]` |
| `FRED_API_KEY` | No | Free at fred.stlouisfed.org |
| `REDDIT_CLIENT_ID` | No | Free at reddit.com/prefs/apps |
| `REDDIT_CLIENT_SECRET` | No | Free at reddit.com/prefs/apps |

### Frontend (Vercel dashboard → Settings → Environment Variables)

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_API_URL` | `https://alphaai-backend.onrender.com` |
| `NEXT_PUBLIC_WS_URL` | `wss://alphaai-backend.onrender.com` |

---

## Free Tier Limits Summary

| Service | Free Limit | Notes |
|---------|-----------|-------|
| Vercel | Unlimited | Hobby plan, no expiry |
| Render | 750 h/month | One service — enough for personal use |
| Neon | 0.5 GB storage | Never sleeps, 190 compute hours/month |
| Cloudflare Tunnel | Unlimited bandwidth | Named tunnel requires free account |
| yfinance | Unlimited | No account needed |
| Ollama | Unlimited | Runs on your hardware |
| FRED API | 120 req/min | Free key, no credit card |
| Reddit PRAW | 100 req/min | Free app registration |

---

## Updating the Deployment

```bash
# Push changes
git add .
git commit -m "update"
git push

# Render auto-deploys on push (if connected to GitHub)
# Vercel auto-deploys on push (if connected to GitHub)
```

---

## Troubleshooting

**"Ollama connection refused" on Render**
→ Your Cloudflare Tunnel isn't running. Start it on your Mac.

**"Database connection failed" on Render**
→ Check `DATABASE_URL` in Render dashboard. Neon requires `?ssl=require`.

**Frontend shows "API error"**
→ Render backend may be sleeping. Wait 30s and refresh (cold start).

**"CORS error" in browser**
→ Add your exact Vercel URL to `CORS_ORIGINS` in Render env vars.
   Must match exactly: `https://your-app.vercel.app` (no trailing slash).
