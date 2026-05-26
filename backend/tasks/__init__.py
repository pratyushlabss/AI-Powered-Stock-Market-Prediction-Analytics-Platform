"""
Unified Celery app that imports all task modules.
Run with: celery -A tasks worker --loglevel=info
"""

from celery import Celery
from config import settings

app = Celery("alphaai", broker=settings.redis_url, backend=settings.redis_url)

app.autodiscover_tasks(["tasks.data_pipeline", "tasks.model_retrain", "tasks.alert_checker"])

app.conf.beat_schedule = {
    "scrape-prices-every-minute": {
        "task": "tasks.data_pipeline.scrape_prices",
        "schedule": 60.0,
    },
    "scrape-news-every-10-minutes": {
        "task": "tasks.data_pipeline.scrape_news",
        "schedule": 600.0,
    },
    "check-alerts-every-30-seconds": {
        "task": "tasks.alert_checker.check_all_alerts",
        "schedule": 30.0,
    },
    "retrain-models-daily": {
        "task": "tasks.model_retrain.retrain_all",
        "schedule": 86400.0,
    },
}
