"""
Lightweight social sentiment scorer using VADER (no API, no model download).
VADER is tuned for social media text and works well on Reddit posts.
"""

import numpy as np

try:
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
    _vader = SentimentIntensityAnalyzer()
except ImportError:
    _vader = None


class SocialSentimentAnalyzer:
    def score(self, posts: list[dict]) -> float:
        """Returns aggregate sentiment in [-1, 1] from Reddit posts."""
        if not posts or _vader is None:
            return 0.0
        scores = []
        for post in posts:
            text = (post.get("title", "") + " " + post.get("body", ""))[:1000]
            vs = _vader.polarity_scores(text)
            # Weight by Reddit upvote score (clipped)
            weight = min(max(post.get("score", 1), 1), 1000)
            scores.append(vs["compound"] * np.log1p(weight))

        total_weight = sum(np.log1p(min(max(p.get("score", 1), 1), 1000)) for p in posts)
        if total_weight == 0:
            return 0.0
        return round(float(sum(scores) / total_weight), 4)
