
from sqlalchemy import Column, String, Text, DateTime, Integer
from datetime import datetime,UTC
import uuid
from database import Base

class DeckDB(Base):
    __tablename__ = "decks"
    id          = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name        = Column(String, nullable=False)
    game        = Column(String, nullable=False)
    format      = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    cards       = Column(Text, nullable=False, default="[]")
    created_at  = Column(DateTime, default=datetime.now(UTC))
    updated_at  = Column(DateTime, default=datetime.now(UTC), onupdate=datetime.now(UTC))


class DeckVersionDB(Base):
    """
    Snapshot history for a deck.
    Auto-created on every PUT /api/decks/{id} (keeps last 10).
    Can also be created manually with a label via POST /api/decks/{id}/versions.
    """
    __tablename__ = "deck_versions"
    id         = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    deck_id    = Column(String, nullable=False, index=True)
    label      = Column(String, nullable=True)   # e.g. "Versão 1 – pré-torneio"
    cards      = Column(Text, nullable=False)
    auto       = Column(Integer, default=1)       # 1 = auto, 0 = manual/named
    created_at = Column(DateTime, default=datetime.now(UTC))

