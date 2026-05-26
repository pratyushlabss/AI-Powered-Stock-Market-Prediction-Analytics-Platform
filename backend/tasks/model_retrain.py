"""
Celery task: retrain LSTM + XGBoost + Ensemble for a ticker daily.
"""

import asyncio
from celery import Celery
from config import settings

app = Celery("alphaai", broker=settings.redis_url, backend=settings.redis_url)


@app.task(name="tasks.model_retrain.retrain_ticker", bind=True)
def retrain_ticker(self, ticker: str):
    self.update_state(state="PROGRESS", meta={"step": "fetching data"})
    asyncio.run(_retrain(ticker, self))
    return {"ticker": ticker, "status": "trained"}


async def _retrain(ticker: str, task=None):
    from data.scrapers.yfinance_scraper import YFinanceScraper
    from data.processors.indicator_engine import IndicatorEngine
    from data.processors.feature_engineer import FeatureEngineer, SEQUENCE_LEN, INDICATOR_FEATURES
    from ml.training.trainer import ModelTrainer

    yf = YFinanceScraper()
    ie = IndicatorEngine()
    fe = FeatureEngineer()

    df = await yf.get_candles(ticker, interval="1d", period="5y")
    if df is None or len(df) < 252:
        raise ValueError(f"Insufficient data for {ticker}")

    df = ie.compute_all(df)
    trainer = ModelTrainer(ticker)

    if task:
        task.update_state(state="PROGRESS", meta={"step": "training LSTM"})
    trainer.train_lstm(df)

    if task:
        task.update_state(state="PROGRESS", meta={"step": "training XGBoost"})
    trainer.train_xgboost(df)

    if task:
        task.update_state(state="PROGRESS", meta={"step": "training Transformer"})
    trainer.train_transformer(df)

    if task:
        task.update_state(state="PROGRESS", meta={"step": "optimizing ensemble weights"})
    trainer.optimize_ensemble_weights(df)


@app.task(name="tasks.model_retrain.retrain_all")
def retrain_all():
    from tasks.data_pipeline import TRACKED_TICKERS
    for ticker in TRACKED_TICKERS:
        retrain_ticker.delay(ticker)


app.conf.beat_schedule = {
    "retrain-models-daily": {
        "task": "tasks.model_retrain.retrain_all",
        "schedule": 86400.0,  # 24 hours
    },
}
