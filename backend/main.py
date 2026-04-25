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

app = FastAPI(title="DeckForge API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./deckforge.db")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class DeckDB(Base):
    __tablename__ = "decks"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    game = Column(String, nullable=False)
    format = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    cards = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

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

@app.get("/")
def root():
    return {"message": "DeckForge API running", "version": "1.0.0"}

@app.get("/health")
def health():
    return {"status": "ok"}

# ─── MAGIC THE GATHERING ───────────────────────────────────────────────────────

@app.get("/api/magic/search")
async def search_magic_cards(q: str, page: int = 1):
    url = f"https://api.scryfall.com/cards/search?q={q}&page={page}"
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(url, timeout=10)
            resp.raise_for_status()
            data = resp.json()
            cards = []
            for c in data.get("data", []):
                cards.append({
                    "id": c.get("id"),
                    "name": c.get("name"),
                    "game": "magic",
                    "mana_cost": c.get("mana_cost", ""),
                    "type_line": c.get("type_line", ""),
                    "oracle_text": c.get("oracle_text", ""),
                    "power": c.get("power"),
                    "toughness": c.get("toughness"),
                    "colors": c.get("colors", []),
                    "rarity": c.get("rarity", ""),
                    "set": c.get("set_name", ""),
                    "image": c.get("image_uris", {}).get("normal") or
                             (c.get("card_faces", [{}])[0].get("image_uris", {}).get("normal")),
                    "image_small": c.get("image_uris", {}).get("small") or
                                   (c.get("card_faces", [{}])[0].get("image_uris", {}).get("small")),
                    "prices": c.get("prices", {}),
                    "legalities": c.get("legalities", {}),
                    "cmc": c.get("cmc", 0),
                })
            return {
                "cards": cards,
                "total": data.get("total_cards", len(cards)),
                "has_more": data.get("has_more", False),
                "page": page,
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
                    "id": str(c.get("id")),
                    "name": c.get("name"),
                    "game": "yugioh",
                    "type": c.get("type", ""),
                    "desc": c.get("desc", ""),
                    "atk": c.get("atk"),
                    "def": c.get("def"),
                    "level": c.get("level"),
                    "race": c.get("race", ""),
                    "attribute": c.get("attribute", ""),
                    "rarity": c.get("card_sets", [{}])[0].get("set_rarity", "") if c.get("card_sets") else "",
                    "image": images[0].get("image_url") if images else None,
                    "image_small": images[0].get("image_url_small") if images else None,
                    "archetype": c.get("archetype", ""),
                })
            meta = data.get("meta", {})
            total = meta.get("total_rows", len(cards))
            return {
                "cards": cards,
                "total": total,
                "has_more": (offset + 20) < total,
                "page": page,
            }
        except Exception as e:
            raise HTTPException(status_code=502, detail=str(e))

@app.get("/api/yugioh/card/{card_id}")
async def get_yugioh_card(card_id: str):
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(f"https://db.ygoprodeck.com/api/v7/cardinfo.php?id={card_id}", timeout=10)
            resp.raise_for_status()
            data = resp.json()
            return data.get("data", [{}])[0]
        except Exception as e:
            raise HTTPException(status_code=502, detail=str(e))

# ─── DECKS CRUD ───────────────────────────────────────────────────────────────

@app.get("/api/decks")
def list_decks(game: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(DeckDB)
    if game:
        query = query.filter(DeckDB.game == game)
    decks = query.order_by(DeckDB.updated_at.desc()).all()
    return [
        {
            "id": d.id,
            "name": d.name,
            "game": d.game,
            "format": d.format,
            "description": d.description,
            "cards": json.loads(d.cards),
            "created_at": d.created_at.isoformat() if d.created_at else None,
            "updated_at": d.updated_at.isoformat() if d.updated_at else None,
        }
        for d in decks
    ]

@app.post("/api/decks", status_code=201)
def create_deck(deck: DeckCreate, db: Session = Depends(get_db)):
    db_deck = DeckDB(
        id=str(uuid.uuid4()),
        name=deck.name,
        game=deck.game,
        format=deck.format,
        description=deck.description,
        cards=json.dumps(deck.cards),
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
    return {
        "id": d.id, "name": d.name, "game": d.game, "format": d.format,
        "description": d.description, "cards": json.loads(d.cards),
        "created_at": d.created_at.isoformat() if d.created_at else None,
    }

@app.put("/api/decks/{deck_id}")
def update_deck(deck_id: str, deck: DeckUpdate, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    if deck.name is not None:
        d.name = deck.name
    if deck.format is not None:
        d.format = deck.format
    if deck.description is not None:
        d.description = deck.description
    if deck.cards is not None:
        d.cards = json.dumps(deck.cards)
    d.updated_at = datetime.utcnow()
    db.commit()
    return {"id": d.id, "name": d.name, "updated": True}

@app.delete("/api/decks/{deck_id}")
def delete_deck(deck_id: str, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    db.delete(d)
    db.commit()
    return {"deleted": True}

@app.get("/api/decks/{deck_id}/export")
def export_deck(deck_id: str, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    return JSONResponse(
        content={"id": d.id, "name": d.name, "game": d.game, "format": d.format,
                 "description": d.description, "cards": json.loads(d.cards)},
        headers={"Content-Disposition": f'attachment; filename="{d.name}.json"'}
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
