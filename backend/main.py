from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import httpx
import json
import os
from typing import Optional
from sqlalchemy import create_engine, Column, String, Text, DateTime, Integer
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from datetime import datetime
from pydantic import BaseModel
import uuid

app = FastAPI(title="DeckSmith TCG API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./decksmith.db")
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ─── MODELS ───────────────────────────────────────────────────────────────────

class DeckDB(Base):
    __tablename__ = "decks"
    id          = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name        = Column(String, nullable=False)
    game        = Column(String, nullable=False)
    format      = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    cards       = Column(Text, nullable=False, default="[]")
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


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
    created_at = Column(DateTime, default=datetime.utcnow)


Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ─── SCHEMAS ──────────────────────────────────────────────────────────────────

class DeckCreate(BaseModel):
    name: str
    game: str
    format: Optional[str] = None
    description: Optional[str] = None
    cards: list = []

class DeckUpdate(BaseModel):
    name: Optional[str] = None
    format: Optional[str] = None
    description: Optional[str] = None
    cards: Optional[list] = None

class VersionCreate(BaseModel):
    label: str


# ─── HEALTH ───────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "DeckSmith TCG API running", "version": "3.0.0"}

@app.get("/health")
def health():
    return {"status": "ok"}


# ─── MAGIC THE GATHERING ──────────────────────────────────────────────────────

def _parse_magic_card(c: dict) -> dict:
    faces = c.get("card_faces", [])
    image = (
        c.get("image_uris", {}).get("normal")
        or (faces[0].get("image_uris", {}).get("normal") if faces else None)
    )
    image_small = (
        c.get("image_uris", {}).get("small")
        or (faces[0].get("image_uris", {}).get("small") if faces else None)
    )
    return {
        "id":          c.get("id"),
        "name":        c.get("name"),
        "game":        "magic",
        "mana_cost":   c.get("mana_cost", ""),
        "type_line":   c.get("type_line", ""),
        "oracle_text": c.get("oracle_text", ""),
        "power":       c.get("power"),
        "toughness":   c.get("toughness"),
        "colors":      c.get("colors", []),
        "rarity":      c.get("rarity", ""),
        "set":         c.get("set_name", ""),
        "image":       image,
        "image_small": image_small,
        "prices":      c.get("prices", {}),
        "legalities":  c.get("legalities", {}),
        "cmc":         c.get("cmc", 0),
    }


@app.get("/api/magic/search")
async def search_magic_cards(q: str, page: int = 1):
    url = f"https://api.scryfall.com/cards/search?q={q}&page={page}"
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(url, timeout=10)
            resp.raise_for_status()
            data = resp.json()
            return {
                "cards":    [_parse_magic_card(c) for c in data.get("data", [])],
                "total":    data.get("total_cards", 0),
                "has_more": data.get("has_more", False),
                "page":     page,
            }
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 404:
                return {"cards": [], "total": 0, "has_more": False, "page": page}
            raise HTTPException(status_code=502, detail=f"Scryfall error: {str(e)}")
        except Exception as e:
            raise HTTPException(status_code=502, detail=str(e))


@app.get("/api/magic/card/{card_id}")
async def get_magic_card(card_id: str):
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(f"https://api.scryfall.com/cards/{card_id}", timeout=10)
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            raise HTTPException(status_code=502, detail=str(e))


# ─── YUGIOH ───────────────────────────────────────────────────────────────────

@app.get("/api/yugioh/search")
async def search_yugioh_cards(q: str, page: int = 1):
    offset = (page - 1) * 20
    url = f"https://db.ygoprodeck.com/api/v7/cardinfo.php?fname={q}&num=20&offset={offset}"
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(url, timeout=10)
            if resp.status_code == 400:
                return {"cards": [], "total": 0, "has_more": False, "page": page}
            resp.raise_for_status()
            data = resp.json()
            cards = []
            for c in data.get("data", []):
                images = c.get("card_images", [{}])
                cards.append({
                    "id":         str(c.get("id")),
                    "name":       c.get("name"),
                    "game":       "yugioh",
                    "type":       c.get("type", ""),
                    "desc":       c.get("desc", ""),
                    "atk":        c.get("atk"),
                    "def":        c.get("def"),
                    "level":      c.get("level"),
                    "race":       c.get("race", ""),
                    "attribute":  c.get("attribute", ""),
                    "rarity":     c.get("card_sets", [{}])[0].get("set_rarity", "") if c.get("card_sets") else "",
                    "image":      images[0].get("image_url") if images else None,
                    "image_small":images[0].get("image_url_small") if images else None,
                    "archetype":  c.get("archetype", ""),
                })
            meta = data.get("meta", {})
            total = meta.get("total_rows", len(cards))
            return {"cards": cards, "total": total, "has_more": (offset + 20) < total, "page": page}
        except Exception as e:
            raise HTTPException(status_code=502, detail=str(e))


@app.get("/api/yugioh/card/{card_id}")
async def get_yugioh_card(card_id: str):
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(
                f"https://db.ygoprodeck.com/api/v7/cardinfo.php?id={card_id}", timeout=10
            )
            resp.raise_for_status()
            return resp.json().get("data", [{}])[0]
        except Exception as e:
            raise HTTPException(status_code=502, detail=str(e))


# ─── DECKS CRUD ───────────────────────────────────────────────────────────────

def _deck_to_dict(d: DeckDB) -> dict:
    return {
        "id":          d.id,
        "name":        d.name,
        "game":        d.game,
        "format":      d.format,
        "description": d.description,
        "cards":       json.loads(d.cards),
        "created_at":  d.created_at.isoformat() if d.created_at else None,
        "updated_at":  d.updated_at.isoformat() if d.updated_at else None,
    }


def _auto_snapshot(deck_id: str, cards_json: str, db: Session):
    """Save an automatic snapshot; prune to keep only the last 10 auto versions."""
    snap = DeckVersionDB(
        id=str(uuid.uuid4()),
        deck_id=deck_id,
        label=None,
        cards=cards_json,
        auto=1,
    )
    db.add(snap)
    db.flush()
    # Prune: keep latest 10 auto snapshots
    auto_versions = (
        db.query(DeckVersionDB)
        .filter(DeckVersionDB.deck_id == deck_id, DeckVersionDB.auto == 1)
        .order_by(DeckVersionDB.created_at.desc())
        .all()
    )
    for old in auto_versions[10:]:
        db.delete(old)


@app.get("/api/decks")
def list_decks(game: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(DeckDB)
    if game:
        query = query.filter(DeckDB.game == game)
    return [_deck_to_dict(d) for d in query.order_by(DeckDB.updated_at.desc()).all()]


@app.post("/api/decks", status_code=201)
def create_deck(deck: DeckCreate, db: Session = Depends(get_db)):
    db_deck = DeckDB(
        id=str(uuid.uuid4()),
        name=deck.name, game=deck.game, format=deck.format,
        description=deck.description, cards=json.dumps(deck.cards),
    )
    db.add(db_deck)
    db.commit()
    db.refresh(db_deck)
    return {"id": db_deck.id, "name": db_deck.name, "game": db_deck.game, "cards": deck.cards}


@app.get("/api/decks/{deck_id}")
def get_deck(deck_id: str, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    return _deck_to_dict(d)


@app.put("/api/decks/{deck_id}")
def update_deck(deck_id: str, deck: DeckUpdate, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")

    # Auto-snapshot current state before overwriting cards
    if deck.cards is not None:
        _auto_snapshot(d.id, d.cards, db)

    if deck.name is not None:        d.name = deck.name
    if deck.format is not None:      d.format = deck.format
    if deck.description is not None: d.description = deck.description
    if deck.cards is not None:       d.cards = json.dumps(deck.cards)
    d.updated_at = datetime.utcnow()
    db.commit()
    return {"id": d.id, "name": d.name, "updated": True}


@app.delete("/api/decks/{deck_id}")
def delete_deck(deck_id: str, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    # Also remove versions
    db.query(DeckVersionDB).filter(DeckVersionDB.deck_id == deck_id).delete()
    db.delete(d)
    db.commit()
    return {"deleted": True}


@app.get("/api/decks/{deck_id}/export")
def export_deck(deck_id: str, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    return JSONResponse(
        content=_deck_to_dict(d),
        headers={"Content-Disposition": f'attachment; filename="{d.name}.json"'},
    )


@app.post("/api/decks/import")
def import_deck(deck_data: dict, db: Session = Depends(get_db)):
    db_deck = DeckDB(
        id=str(uuid.uuid4()),
        name=deck_data.get("name", "Imported Deck"),
        game=deck_data.get("game", "magic"),
        format=deck_data.get("format"),
        description=deck_data.get("description"),
        cards=json.dumps(deck_data.get("cards", [])),
    )
    db.add(db_deck)
    db.commit()
    return {"id": db_deck.id, "imported": True}


# ─── DECK VERSIONS ────────────────────────────────────────────────────────────

@app.get("/api/decks/{deck_id}/versions")
def list_versions(deck_id: str, db: Session = Depends(get_db)):
    versions = (
        db.query(DeckVersionDB)
        .filter(DeckVersionDB.deck_id == deck_id)
        .order_by(DeckVersionDB.created_at.desc())
        .all()
    )
    return [
        {
            "id":         v.id,
            "deck_id":    v.deck_id,
            "label":      v.label or f"Auto {v.created_at.strftime('%d/%m %H:%M') if v.created_at else ''}",
            "auto":       bool(v.auto),
            "cards":      json.loads(v.cards),
            "created_at": v.created_at.isoformat() if v.created_at else None,
        }
        for v in versions
    ]


@app.post("/api/decks/{deck_id}/versions", status_code=201)
def create_named_version(deck_id: str, body: VersionCreate, db: Session = Depends(get_db)):
    """Manually save a named snapshot of the deck's current state."""
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    snap = DeckVersionDB(
        id=str(uuid.uuid4()),
        deck_id=deck_id,
        label=body.label,
        cards=d.cards,
        auto=0,
    )
    db.add(snap)
    db.commit()
    return {"id": snap.id, "label": snap.label, "saved": True}


@app.post("/api/decks/{deck_id}/versions/{version_id}/restore")
def restore_version(deck_id: str, version_id: str, db: Session = Depends(get_db)):
    """Restore a deck to a previous snapshot (auto-snapshots current first)."""
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    v = db.query(DeckVersionDB).filter(
        DeckVersionDB.id == version_id,
        DeckVersionDB.deck_id == deck_id,
    ).first()
    if not v:
        raise HTTPException(status_code=404, detail="Version not found")

    # Snapshot current state before restoring
    _auto_snapshot(d.id, d.cards, db)

    d.cards = v.cards
    d.updated_at = datetime.utcnow()
    db.commit()
    return {"restored": True, "version_id": version_id}


@app.delete("/api/decks/{deck_id}/versions/{version_id}")
def delete_version(deck_id: str, version_id: str, db: Session = Depends(get_db)):
    v = db.query(DeckVersionDB).filter(
        DeckVersionDB.id == version_id,
        DeckVersionDB.deck_id == deck_id,
    ).first()
    if not v:
        raise HTTPException(status_code=404, detail="Version not found")
    db.delete(v)
    db.commit()
    return {"deleted": True}
