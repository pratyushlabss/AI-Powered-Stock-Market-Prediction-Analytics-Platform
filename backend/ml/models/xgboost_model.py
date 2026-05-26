import pickle
from pathlib import Path
import numpy as np
import xgboost as xgb


class XGBoostSignal:
    """
    XGBoost binary classifier trained on technical indicators.
    Outputs probability(price UP next N days) in [0, 1].
    """

    DEFAULT_PARAMS = {
        "objective": "binary:logistic",
        "eval_metric": "logloss",
        "max_depth": 6,
        "learning_rate": 0.05,
        "n_estimators": 300,
        "subsample": 0.8,
        "colsample_bytree": 0.8,
        "min_child_weight": 3,
        "gamma": 0.1,
        "reg_alpha": 0.1,
        "reg_lambda": 1.0,
        "tree_method": "hist",
        "random_state": 42,
    }

    def __init__(self, params: dict | None = None):
        self.model = xgb.XGBClassifier(**(params or self.DEFAULT_PARAMS))
        self.feature_names: list[str] = []

    def fit(self, X: np.ndarray, y: np.ndarray, feature_names: list[str], eval_set=None):
        self.feature_names = feature_names
        self.model.fit(
            X, y,
            eval_set=eval_set,
            verbose=False,
        )
        return self

    def predict_proba(self, indicators: dict) -> float:
        """indicators: flat dict of feature_name -> float"""
        x = np.array([[indicators.get(f, 0.0) for f in self.feature_names]])
        return float(self.model.predict_proba(x)[0, 1])

    def feature_importance(self) -> dict:
        return dict(zip(self.feature_names, self.model.feature_importances_))

    def save(self, path: str):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        with open(path, "wb") as f:
            pickle.dump({"model": self.model, "feature_names": self.feature_names}, f)

    @classmethod
    def load(cls, path: str) -> "XGBoostSignal":
        with open(path, "rb") as f:
            state = pickle.load(f)
        obj = cls()
        obj.model = state["model"]
        obj.feature_names = state["feature_names"]
        return obj
