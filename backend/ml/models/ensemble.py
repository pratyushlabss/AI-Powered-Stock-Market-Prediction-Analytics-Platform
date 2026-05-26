import pickle
from pathlib import Path

MODEL_DIR = Path(__file__).parent.parent / "saved_models"

DEFAULT_WEIGHTS = {
    "lstm": 0.35,
    "transformer": 0.25,
    "xgboost": 0.30,
    "sentiment": 0.10,
}


class HybridEnsemble:
    """
    Weighted ensemble of LSTM + Transformer + XGBoost + FinBERT sentiment.

    Each sub-model outputs a probability in [0, 1] where:
      >0.55 → UP direction
      <0.45 → DOWN direction
      otherwise → NEUTRAL

    Weights are backtested per-ticker and stored in saved_models/<ticker>_weights.pkl.
    Falls back to DEFAULT_WEIGHTS if no per-ticker weights exist.
    """

    def __init__(self, ticker: str):
        self.ticker = ticker
        self._lstm = None
        self._transformer = None
        self._xgb = None
        self.weights = self._load_weights()

    def _load_weights(self) -> dict:
        path = MODEL_DIR / f"{self.ticker}_weights.pkl"
        if path.exists():
            with open(path, "rb") as f:
                return pickle.load(f)
        return DEFAULT_WEIGHTS.copy()

    def _get_lstm(self):
        if self._lstm is None:
            from ml.models.lstm_model import LSTMPredictor
            path = MODEL_DIR / f"{self.ticker}_lstm.pt"
            if not path.exists():
                raise FileNotFoundError(path)
            self._lstm = LSTMPredictor.load(str(path))
        return self._lstm

    def _get_transformer(self):
        if self._transformer is None:
            from ml.models.transformer_model import StockTransformer
            path = MODEL_DIR / f"{self.ticker}_transformer.pt"
            if not path.exists():
                raise FileNotFoundError(path)
            self._transformer = StockTransformer.load(str(path))
        return self._transformer

    def _get_xgb(self):
        if self._xgb is None:
            from ml.models.xgboost_model import XGBoostSignal
            path = MODEL_DIR / f"{self.ticker}_xgb.pkl"
            if not path.exists():
                raise FileNotFoundError(path)
            self._xgb = XGBoostSignal.load(str(path))
        return self._xgb

    def predict(self, features: dict) -> dict:
        """
        features must contain:
          sequences      — np.ndarray (1, seq_len, n_features)
          indicators     — dict[str, float]
          sentiment_score — float in [-1, 1]
        """
        lstm_prob  = self._get_lstm().predict_proba(features["sequences"])
        trans_prob = self._get_transformer().predict_proba(features["sequences"])
        xgb_prob   = self._get_xgb().predict_proba(features["indicators"])
        sentiment  = float(features.get("sentiment_score", 0.0))
        # Map sentiment from [-1,1] → [0,1]
        sent_prob  = (sentiment + 1) / 2

        w = self.weights
        final_prob = (
            w["lstm"]        * lstm_prob +
            w["transformer"] * trans_prob +
            w["xgboost"]     * xgb_prob +
            w["sentiment"]   * sent_prob
        )

        if final_prob > 0.55:
            direction = "UP"
        elif final_prob < 0.45:
            direction = "DOWN"
        else:
            direction = "NEUTRAL"

        confidence = round(abs(final_prob - 0.5) * 200, 1)  # 0–100

        if direction == "UP" and confidence >= 60:
            signal = "BUY"
        elif direction == "DOWN" and confidence >= 60:
            signal = "SELL"
        else:
            signal = "HOLD"

        return {
            "direction":   direction,
            "signal":      signal,
            "confidence":  confidence,
            "probability": round(final_prob, 4),
            "component_scores": {
                "lstm":        round(lstm_prob, 4),
                "transformer": round(trans_prob, 4),
                "xgboost":     round(xgb_prob, 4),
                "sentiment":   round(sentiment, 4),
            },
        }

    def save_weights(self, weights: dict):
        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        with open(MODEL_DIR / f"{self.ticker}_weights.pkl", "wb") as f:
            pickle.dump(weights, f)
        self.weights = weights
