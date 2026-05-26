import numpy as np
import pickle
from pathlib import Path


class Normalizer:
    """Per-ticker min-max or z-score normalizer, persisted to disk."""

    def __init__(self, method: str = "zscore"):
        self.method = method
        self.params: dict = {}

    def fit(self, X: np.ndarray) -> "Normalizer":
        if self.method == "zscore":
            self.params = {"mean": X.mean(axis=0), "std": X.std(axis=0) + 1e-8}
        else:
            self.params = {"min": X.min(axis=0), "max": X.max(axis=0) + 1e-8}
        return self

    def transform(self, X: np.ndarray) -> np.ndarray:
        if self.method == "zscore":
            return (X - self.params["mean"]) / self.params["std"]
        return (X - self.params["min"]) / (self.params["max"] - self.params["min"])

    def fit_transform(self, X: np.ndarray) -> np.ndarray:
        return self.fit(X).transform(X)

    def inverse_transform(self, X: np.ndarray) -> np.ndarray:
        if self.method == "zscore":
            return X * self.params["std"] + self.params["mean"]
        return X * (self.params["max"] - self.params["min"]) + self.params["min"]

    def save(self, path: str):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        with open(path, "wb") as f:
            pickle.dump({"method": self.method, "params": self.params}, f)

    @classmethod
    def load(cls, path: str) -> "Normalizer":
        with open(path, "rb") as f:
            state = pickle.load(f)
        n = cls(method=state["method"])
        n.params = state["params"]
        return n
