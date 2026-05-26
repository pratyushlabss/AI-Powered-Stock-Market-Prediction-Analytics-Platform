import numpy as np
import pandas as pd
from typing import Literal


SEQUENCE_LEN = 60  # days of history fed into LSTM/Transformer
HORIZON_DAYS = {"1d": 1, "1w": 5, "1m": 21, "3m": 63}

INDICATOR_FEATURES = [
    "RSI_14", "MACD_12_26_9", "MACDh_12_26_9", "MACDs_12_26_9",
    "BBL_5_2.0", "BBM_5_2.0", "BBU_5_2.0",
    "ATRr_14", "OBV", "MFI_14", "ADX_14",
    "SMA_20", "SMA_50", "EMA_12", "EMA_26",
    "STOCHk_14_3_3", "STOCHd_14_3_3",
    "returns_1d", "returns_5d", "returns_20d",
    "vol_ratio", "price_vs_sma20", "price_vs_sma50",
    "high_low_range",
]


class FeatureEngineer:
    def build_features(self, df: pd.DataFrame, horizon: str = "1d") -> dict:
        """
        Returns a dict with:
          sequences  — (1, SEQUENCE_LEN, n_features) float32 array for LSTM/Transformer
          indicators — flat dict of latest indicator values for XGBoost
          sentiment_score — placeholder 0.0 (filled by caller)
        """
        df = df.copy().fillna(0)
        available = [c for c in INDICATOR_FEATURES if c in df.columns]

        # LSTM / Transformer input
        seq = df[available].values[-SEQUENCE_LEN:]
        if len(seq) < SEQUENCE_LEN:
            pad = np.zeros((SEQUENCE_LEN - len(seq), len(available)))
            seq = np.vstack([pad, seq])

        # Normalize per feature
        means = seq.mean(axis=0)
        stds = seq.std(axis=0) + 1e-8
        seq_norm = (seq - means) / stds
        sequences = seq_norm[np.newaxis, :, :].astype(np.float32)

        # XGBoost flat features (latest row)
        last = df.iloc[-1]
        indicators = {col: float(last.get(col, 0.0)) for col in available}
        indicators["close"] = float(last["Close"])
        indicators["volume"] = float(last["Volume"])
        indicators["horizon_days"] = HORIZON_DAYS.get(horizon, 1)

        return {
            "sequences": sequences,
            "indicators": indicators,
            "sentiment_score": 0.0,
        }

    def compute_price_targets(
        self,
        df: pd.DataFrame,
        direction: str,
        horizon: str,
    ) -> dict:
        close = float(df["Close"].iloc[-1])
        atr = float(df.get("ATRr_14", pd.Series([close * 0.02])).iloc[-1])
        days = HORIZON_DAYS.get(horizon, 1)
        mult = np.sqrt(days)

        if direction == "UP":
            target = round(close + 2 * atr * mult, 4)
            stop   = round(close - 1.5 * atr, 4)
        elif direction == "DOWN":
            target = round(close - 2 * atr * mult, 4)
            stop   = round(close + 1.5 * atr, 4)
        else:
            target = close
            stop   = close

        return {
            "current_price": close,
            "price_target": target,
            "stop_loss": stop,
            "risk_reward": round(abs(target - close) / max(abs(stop - close), 0.01), 2),
        }
