from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import stocks, predict, sentiment, portfolio, backtest, alerts, chat, rag, intraday, analytics
from api.websockets import price_stream, alert_stream
from data.storage.database import init_db
from config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="AlphaAI Quant API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stocks.router,    prefix="/api/stocks",    tags=["stocks"])
app.include_router(predict.router,   prefix="/api/predict",   tags=["predictions"])
app.include_router(sentiment.router, prefix="/api/sentiment", tags=["sentiment"])
app.include_router(portfolio.router, prefix="/api/portfolio", tags=["portfolio"])
app.include_router(backtest.router,  prefix="/api/backtest",  tags=["backtest"])
app.include_router(alerts.router,    prefix="/api/alerts",    tags=["alerts"])
app.include_router(chat.router,      prefix="/api/chat",      tags=["chat"])
app.include_router(rag.router,       prefix="/api/rag",       tags=["rag"])
app.include_router(intraday.router,  prefix="/api/intraday",  tags=["intraday"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])

app.include_router(price_stream.router,  prefix="/ws", tags=["websocket"])
app.include_router(alert_stream.router,  prefix="/ws", tags=["websocket"])


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}
