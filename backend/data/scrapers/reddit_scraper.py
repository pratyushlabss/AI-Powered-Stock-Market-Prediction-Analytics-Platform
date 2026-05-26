import asyncio
from functools import partial
from config import settings

FINANCE_SUBREDDITS = ["wallstreetbets", "stocks", "investing", "IndiaInvestments", "IndianStockMarket"]


class RedditScraper:
    """Social sentiment scraper using PRAW (Reddit API)."""

    def __init__(self):
        self._reddit = None

    def _get_reddit(self):
        if self._reddit is not None:
            return self._reddit
        if not settings.reddit_client_id:
            return None
        try:
            import praw
            self._reddit = praw.Reddit(
                client_id=settings.reddit_client_id,
                client_secret=settings.reddit_client_secret,
                user_agent=settings.reddit_user_agent,
            )
        except Exception:
            pass
        return self._reddit

    async def get_posts(self, ticker: str, limit: int = 20) -> list[dict]:
        loop = asyncio.get_event_loop()
        fn = partial(self._fetch_posts, ticker, limit)
        return await loop.run_in_executor(None, fn)

    def _fetch_posts(self, ticker: str, limit: int) -> list[dict]:
        reddit = self._get_reddit()
        if reddit is None:
            return []

        # Strip exchange suffixes for search
        symbol = ticker.replace(".NS", "").replace(".BO", "")
        posts = []
        try:
            for sub in FINANCE_SUBREDDITS[:3]:
                subreddit = reddit.subreddit(sub)
                for post in subreddit.search(symbol, time_filter="week", limit=limit // 3):
                    posts.append({
                        "title": post.title,
                        "body": post.selftext[:500] if post.selftext else "",
                        "score": post.score,
                        "subreddit": sub,
                        "url": post.url,
                    })
        except Exception:
            pass
        return posts[:limit]
