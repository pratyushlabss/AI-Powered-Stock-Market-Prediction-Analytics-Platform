"""
Single entry-point for training all three models for a ticker.
Called by Celery retrain task and the standalone training scripts.
"""

import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.model_selection import TimeSeriesSplit

from data.processors.feature_engineer import (
    FeatureEngineer, SEQUENCE_LEN, INDICATOR_FEATURES, HORIZON_DAYS
)
from ml.models.lstm_model import LSTMPredictor
from ml.models.transformer_model import StockTransformer
from ml.models.xgboost_model import XGBoostSignal
from ml.models.ensemble import DEFAULT_WEIGHTS

MODEL_DIR = Path(__file__).parent.parent / "saved_models"
HORIZON = "1d"


class ModelTrainer:
    def __init__(self, ticker: str, horizon: str = "1d"):
        self.ticker = ticker
        self.horizon = horizon
        self.fe = FeatureEngineer()

    def _build_dataset(self, df: pd.DataFrame):
        """Build (X_seq, X_tab, y) from indicator DataFrame."""
        available = [c for c in INDICATOR_FEATURES if c in df.columns]
        days = HORIZON_DAYS[self.horizon]

        X_seq, X_tab, y = [], [], []
        for i in range(SEQUENCE_LEN, len(df) - days):
            window = df.iloc[i - SEQUENCE_LEN: i][available].values
            means = window.mean(axis=0); stds = window.std(axis=0) + 1e-8
            X_seq.append((window - means) / stds)

            row = {col: float(df.iloc[i][col]) for col in available}
            row["close"] = float(df.iloc[i]["Close"])
            row["volume"] = float(df.iloc[i]["Volume"])
            row["horizon_days"] = days
            X_tab.append(row)

            future_ret = (df.iloc[i + days]["Close"] - df.iloc[i]["Close"]) / df.iloc[i]["Close"]
            y.append(1 if future_ret > 0 else 0)

        return (
            np.array(X_seq, dtype=np.float32),
            X_tab,
            np.array(y),
            available,
        )

    def train_lstm(self, df: pd.DataFrame, epochs: int = 50, lr: float = 1e-3):
        import torch, torch.nn as nn
        from torch.utils.data import DataLoader, TensorDataset
        from ml.models.lstm_model import DEVICE

        X_seq, _, y, available = self._build_dataset(df)
        split = int(len(X_seq) * 0.8)
        X_tr, y_tr = X_seq[:split], y[:split]
        X_val, y_val = X_seq[split:], y[split:]

        ds_tr  = TensorDataset(torch.tensor(X_tr), torch.tensor(y_tr, dtype=torch.float32))
        ds_val = TensorDataset(torch.tensor(X_val), torch.tensor(y_val, dtype=torch.float32))
        dl_tr  = DataLoader(ds_tr, batch_size=32, shuffle=True)

        model = LSTMPredictor(input_size=len(available))
        opt   = torch.optim.Adam(model.net.parameters(), lr=lr, weight_decay=1e-4)
        loss_fn = nn.BCELoss()

        model.net.train()
        for epoch in range(epochs):
            for xb, yb in dl_tr:
                xb, yb = xb.to(DEVICE), yb.to(DEVICE)
                opt.zero_grad()
                pred = model.net(xb)
                loss = loss_fn(pred, yb)
                loss.backward()
                torch.nn.utils.clip_grad_norm_(model.net.parameters(), 1.0)
                opt.step()

        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        model.save(str(MODEL_DIR / f"{self.ticker}_lstm.pt"))
        return model

    def train_transformer(self, df: pd.DataFrame, epochs: int = 40, lr: float = 5e-4):
        import torch, torch.nn as nn
        from torch.utils.data import DataLoader, TensorDataset
        from ml.models.transformer_model import DEVICE

        X_seq, _, y, available = self._build_dataset(df)
        split = int(len(X_seq) * 0.8)
        ds_tr  = TensorDataset(torch.tensor(X_seq[:split]), torch.tensor(y[:split], dtype=torch.float32))
        dl_tr  = DataLoader(ds_tr, batch_size=32, shuffle=True)

        model = StockTransformer(input_size=len(available))
        opt   = torch.optim.AdamW(model.net.parameters(), lr=lr, weight_decay=1e-3)
        sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=epochs)
        loss_fn = nn.BCELoss()

        model.net.train()
        for epoch in range(epochs):
            for xb, yb in dl_tr:
                xb, yb = xb.to(DEVICE), yb.to(DEVICE)
                opt.zero_grad()
                pred = model.net(xb)
                loss = loss_fn(pred, yb)
                loss.backward()
                opt.step()
            sched.step()

        model.save(str(MODEL_DIR / f"{self.ticker}_transformer.pt"))
        return model

    def train_xgboost(self, df: pd.DataFrame):
        _, X_tab, y, available = self._build_dataset(df)
        feature_names = list(X_tab[0].keys())
        X = np.array([[row[f] for f in feature_names] for row in X_tab])

        split = int(len(X) * 0.8)
        X_tr, y_tr = X[:split], y[:split]
        X_val, y_val = X[split:], y[split:]

        model = XGBoostSignal()
        model.fit(X_tr, y_tr, feature_names, eval_set=[(X_val, y_val)])
        model.save(str(MODEL_DIR / f"{self.ticker}_xgb.pkl"))
        return model

    def optimize_ensemble_weights(self, df: pd.DataFrame) -> dict:
        """
        Brute-force search over weight combinations to maximize accuracy
        on a held-out validation set. Saves the best weights.
        """
        import pickle
        X_seq, X_tab, y, available = self._build_dataset(df)
        split = int(len(X_seq) * 0.8)
        X_seq_val, X_tab_val, y_val = X_seq[split:], X_tab[split:], y[split:]

        lstm_path  = MODEL_DIR / f"{self.ticker}_lstm.pt"
        trans_path = MODEL_DIR / f"{self.ticker}_transformer.pt"
        xgb_path   = MODEL_DIR / f"{self.ticker}_xgb.pkl"

        if not all(p.exists() for p in [lstm_path, trans_path, xgb_path]):
            return DEFAULT_WEIGHTS.copy()

        from ml.models.lstm_model import LSTMPredictor
        from ml.models.transformer_model import StockTransformer
        from ml.models.xgboost_model import XGBoostSignal

        lstm  = LSTMPredictor.load(str(lstm_path))
        trans = StockTransformer.load(str(trans_path))
        xgb   = XGBoostSignal.load(str(xgb_path))

        lstm_probs  = np.array([lstm.predict_proba(x[np.newaxis])  for x in X_seq_val])
        trans_probs = np.array([trans.predict_proba(x[np.newaxis]) for x in X_seq_val])
        xgb_probs   = np.array([xgb.predict_proba(row)             for row in X_tab_val])
        sent_probs   = np.full(len(y_val), 0.5)

        best_acc, best_w = 0.0, DEFAULT_WEIGHTS.copy()
        rng = np.random.default_rng(42)
        for _ in range(500):
            w = rng.dirichlet([2, 2, 2, 0.5])  # keep sentiment weight low
            final = w[0]*lstm_probs + w[1]*trans_probs + w[2]*xgb_probs + w[3]*sent_probs
            preds = (final > 0.5).astype(int)
            acc = float((preds == y_val).mean())
            if acc > best_acc:
                best_acc = acc
                best_w = {"lstm": w[0], "transformer": w[1], "xgboost": w[2], "sentiment": w[3]}

        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        with open(MODEL_DIR / f"{self.ticker}_weights.pkl", "wb") as f:
            pickle.dump(best_w, f)
        return best_w
