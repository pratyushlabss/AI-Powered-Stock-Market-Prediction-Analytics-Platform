"""
Evaluate all trained models on the last 6 months of data (out-of-sample).
Usage: python evaluate_models.py --tickers "AAPL,MSFT,RELIANCE.NS"
"""

import argparse
import asyncio
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from data.scrapers.yfinance_scraper import YFinanceScraper
from data.processors.indicator_engine import IndicatorEngine
from data.processors.feature_engineer import FeatureEngineer, SEQUENCE_LEN, INDICATOR_FEATURES


async def evaluate(ticker: str):
    from ml.models.ensemble import HybridEnsemble
    yf = YFinanceScraper()
    ie = IndicatorEngine()
    fe = FeatureEngineer()

    df = await yf.get_candles(ticker, interval="1d", period="2y")
    if df is None or len(df) < 252:
        print(f"[{ticker}] Insufficient data.")
        return

    df = ie.compute_all(df)
    # Use last 6 months as test set
    test_df = df.iloc[-126:].copy()

    available = [c for c in INDICATOR_FEATURES if c in test_df.columns]
    correct, total = 0, 0
    buy_correct, sell_correct = 0, 0
    buy_total, sell_total = 0, 0

    try:
        ensemble = HybridEnsemble(ticker)
    except FileNotFoundError:
        print(f"[{ticker}] No trained model found. Run training scripts first.")
        return

    for i in range(SEQUENCE_LEN, len(test_df) - 1):
        window = test_df.iloc[i - SEQUENCE_LEN: i]
        seq = window[available].values.astype(np.float32)
        means = seq.mean(axis=0); stds = seq.std(axis=0) + 1e-8
        seq_norm = (seq - means) / stds

        indicators = {col: float(test_df.iloc[i][col]) for col in available}
        indicators["close"] = float(test_df.iloc[i]["Close"])
        indicators["volume"] = float(test_df.iloc[i]["Volume"])
        indicators["horizon_days"] = 1

        features = {
            "sequences": seq_norm[np.newaxis].astype(np.float32),
            "indicators": indicators,
            "sentiment_score": 0.0,
        }

        result = ensemble.predict(features)
        actual_up = test_df.iloc[i + 1]["Close"] > test_df.iloc[i]["Close"]

        if result["direction"] == "UP":
            buy_total += 1
            if actual_up: buy_correct += 1
        elif result["direction"] == "DOWN":
            sell_total += 1
            if not actual_up: sell_correct += 1

        pred_up = result["direction"] == "UP"
        if pred_up == actual_up:
            correct += 1
        total += 1

    acc = correct / total if total else 0
    buy_prec  = buy_correct / buy_total if buy_total else 0
    sell_prec = sell_correct / sell_total if sell_total else 0

    print(f"\n[{ticker}] Out-of-sample evaluation ({total} samples):")
    print(f"  Overall accuracy : {acc:.1%}")
    print(f"  BUY  precision   : {buy_prec:.1%}  ({buy_correct}/{buy_total})")
    print(f"  SELL precision   : {sell_prec:.1%}  ({sell_correct}/{sell_total})")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--tickers", required=True)
    args = parser.parse_args()
    tickers = [t.strip() for t in args.tickers.split(",")]
    for ticker in tickers:
        await evaluate(ticker)


if __name__ == "__main__":
    asyncio.run(main())
