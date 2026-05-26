"""
FinBERT sentiment analyzer (ProsusAI/finbert).
Runs locally — no API key needed.
Lazily loaded on first use to keep startup fast.
"""

from typing import Optional
import numpy as np

MODEL_NAME = "ProsusAI/finbert"


class FinBERTSentiment:
    def __init__(self):
        self._pipeline = None

    def _get_pipeline(self):
        if self._pipeline is None:
            from transformers import pipeline
            self._pipeline = pipeline(
                "text-classification",
                model=MODEL_NAME,
                tokenizer=MODEL_NAME,
                top_k=None,
                truncation=True,
                max_length=512,
                device=-1,  # CPU; set to 0 for CUDA GPU
            )
        return self._pipeline

    async def score_articles(self, articles: list[dict]) -> float:
        """Returns a single aggregate sentiment score in [-1, 1]."""
        if not articles:
            return 0.0
        texts = [
            (a.get("headline", "") + " " + a.get("summary", ""))[:512]
            for a in articles
        ]
        scores = self._score_texts(texts)
        return round(float(np.mean(scores)), 4)

    async def score_articles_detailed(self, articles: list[dict]) -> list[dict]:
        """Returns articles annotated with individual sentiment scores."""
        if not articles:
            return []
        texts = [(a.get("headline", "") + " " + a.get("summary", ""))[:512] for a in articles]
        scores = self._score_texts(texts)
        return [{**a, "sentiment": round(float(s), 4)} for a, s in zip(articles, scores)]

    def _score_texts(self, texts: list[str]) -> list[float]:
        pipe = self._get_pipeline()
        results = pipe(texts)
        scores = []
        for res in results:
            label_scores = {r["label"]: r["score"] for r in res}
            score = (
                label_scores.get("positive", 0.0)
                - label_scores.get("negative", 0.0)
            )
            scores.append(score)
        return scores
