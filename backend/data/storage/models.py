from datetime import datetime
from sqlalchemy import String, Float, Integer, DateTime, Boolean, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column
from data.storage.database import Base


class OHLCVRecord(Base):
    __tablename__ = "ohlcv"

    id:        Mapped[int]      = mapped_column(Integer, primary_key=True)
    ticker:    Mapped[str]      = mapped_column(String(20), index=True)
    ts:        Mapped[datetime] = mapped_column(DateTime, index=True)
    open:      Mapped[float]    = mapped_column(Float)
    high:      Mapped[float]    = mapped_column(Float)
    low:       Mapped[float]    = mapped_column(Float)
    close:     Mapped[float]    = mapped_column(Float)
    volume:    Mapped[float]    = mapped_column(Float)
    interval:  Mapped[str]      = mapped_column(String(5), default="1d")


class PredictionRecord(Base):
    __tablename__ = "predictions"

    id:          Mapped[int]      = mapped_column(Integer, primary_key=True)
    ticker:      Mapped[str]      = mapped_column(String(20), index=True)
    ts:          Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    horizon:     Mapped[str]      = mapped_column(String(5))
    direction:   Mapped[str]      = mapped_column(String(10))
    confidence:  Mapped[float]    = mapped_column(Float)
    signal:      Mapped[str]      = mapped_column(String(10))
    components:  Mapped[dict]     = mapped_column(JSON)


class NewsArticle(Base):
    __tablename__ = "news"

    id:             Mapped[int]      = mapped_column(Integer, primary_key=True)
    ticker:         Mapped[str]      = mapped_column(String(20), index=True)
    published_at:   Mapped[datetime] = mapped_column(DateTime, index=True)
    headline:       Mapped[str]      = mapped_column(Text)
    source:         Mapped[str]      = mapped_column(String(100))
    url:            Mapped[str]      = mapped_column(Text)
    sentiment:      Mapped[float]    = mapped_column(Float, nullable=True)


class Alert(Base):
    __tablename__ = "alerts"

    id:          Mapped[int]  = mapped_column(Integer, primary_key=True)
    ticker:      Mapped[str]  = mapped_column(String(20))
    alert_type:  Mapped[str]  = mapped_column(String(30))
    threshold:   Mapped[float]= mapped_column(Float, nullable=True)
    notify_via:  Mapped[str]  = mapped_column(String(20), default="websocket")
    active:      Mapped[bool] = mapped_column(Boolean, default=True)
    created_at:  Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
