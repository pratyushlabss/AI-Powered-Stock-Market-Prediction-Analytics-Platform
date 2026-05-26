from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Literal

from ml.models.ensemble import HybridEnsemble
from data.scrapers.yfinance_scraper import YFinanceScraper
from data.processors.feature_engineer import FeatureEngineer
from data.processors.indicator_engine import IndicatorEngine
from ml.sentiment.finbert import FinBERTSentiment
from data.scrapers.news_scraper import NewsScraper

router = APIRouter()
yf = YFinanceScraper()
fe = FeatureEngineer()
ie = IndicatorEngine()
finbert = FinBERTSentiment()
news_scraper = NewsScraper()


class PredictRequest(BaseModel):
    ticker: str
    horizon: Literal["1d", "1w", "1m", "3m"] = "1d"


@router.post("/")
async def predict(req: PredictRequest):
    """Run ensemble prediction for a ticker and horizon."""
    try:
        df = await yf.get_candles(req.ticker, interval="1d", period="2y")
        if df is None or len(df) < 60:
            raise HTTPException(status_code=422, detail="Insufficient data for prediction")

        df = ie.compute_all(df)
        features = fe.build_features(df, horizon=req.horizon)

        news = await news_scraper.get_latest(req.ticker, limit=10)
        sentiment_score = await finbert.score_articles(news)
        features["sentiment_score"] = sentiment_score

        ensemble = HybridEnsemble(req.ticker)
        result = ensemble.predict(features)

        price_targets = fe.compute_price_targets(df, result["direction"], req.horizon)
        result.update(price_targets)
        result["ticker"] = req.ticker
        result["horizon"] = req.horizon
        return result

    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=f"No trained model for {req.ticker}. Train it first via /api/predict/train.",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/train")
async def trigger_training(ticker: str):
    """Queue a model training job for a ticker via Celery."""
    from tasks.model_retrain import retrain_ticker
    job = retrain_ticker.delay(ticker)
    return {"task_id": job.id, "ticker": ticker, "status": "queued"}


@router.get("/status/{task_id}")
async def training_status(task_id: str):
    from celery.result import AsyncResult
    result = AsyncResult(task_id)
    return {"task_id": task_id, "status": result.status, "result": result.result}


@router.get("/signals/batch")
async def batch_signals(tickers: str):
    """Quick BUY/SELL/HOLD signals for a watchlist without full prediction."""
    ticker_list = [t.strip() for t in tickers.split(",") if t.strip()]
    signals = []
    for ticker in ticker_list:
        try:
            df = await yf.get_candles(ticker, interval="1d", period="6mo")
            df = ie.compute_all(df)
            features = fe.build_features(df, horizon="1d")
            features["sentiment_score"] = 0.0  # skip sentiment for speed
            ensemble = HybridEnsemble(ticker)
            result = ensemble.predict(features)
            signals.append({"ticker": ticker, **result})
        except Exception:
            signals.append({"ticker": ticker, "signal": "N/A", "confidence": 0})
    return signals
