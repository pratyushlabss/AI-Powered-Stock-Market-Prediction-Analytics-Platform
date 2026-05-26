from fastapi import APIRouter, Query
from data.scrapers.news_scraper import NewsScraper
from data.scrapers.reddit_scraper import RedditScraper
from ml.sentiment.finbert import FinBERTSentiment
from ml.sentiment.social_sentiment import SocialSentimentAnalyzer

router = APIRouter()
news_scraper = NewsScraper()
reddit_scraper = RedditScraper()
finbert = FinBERTSentiment()
social_analyzer = SocialSentimentAnalyzer()


@router.get("/{ticker}")
async def get_sentiment(ticker: str, limit: int = Query(20, le=50)):
    """Aggregate sentiment: news (FinBERT) + Reddit."""
    news = await news_scraper.get_latest(ticker, limit=limit)
    news_score = await finbert.score_articles(news)

    reddit_posts = await reddit_scraper.get_posts(ticker, limit=limit)
    reddit_score = social_analyzer.score(reddit_posts)

    combined = round(0.6 * news_score + 0.4 * reddit_score, 4)
    label = "BULLISH" if combined > 0.1 else "BEARISH" if combined < -0.1 else "NEUTRAL"

    return {
        "ticker": ticker,
        "overall_score": combined,
        "label": label,
        "news_score": news_score,
        "reddit_score": reddit_score,
        "news_articles": news[:5],
        "reddit_posts": reddit_posts[:5],
    }


@router.get("/{ticker}/news")
async def get_news(ticker: str, limit: int = Query(20, le=50)):
    news = await news_scraper.get_latest(ticker, limit=limit)
    scored = await finbert.score_articles_detailed(news)
    return {"ticker": ticker, "articles": scored}
