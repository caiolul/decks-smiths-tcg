from fastapi import  HTTPException, Depends, APIRouter
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import Optional
from database.models import DeckDB, DeckVersionDB
from database.schema import DeckCreate, DeckUpdate, VersionCreate
import uuid
from database import get_db
from utils.utils import _deck_to_dict,_auto_snapshot
import json
from datetime import datetime, UTC




router = APIRouter()

@router.get("/decks")
def list_decks(game: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(DeckDB)
    if game:
        query = query.filter(DeckDB.game == game)
    return [_deck_to_dict(d) for d in query.order_by(DeckDB.updated_at.desc()).all()]


@router.post("/decks", status_code=201)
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


@router.get("/decks/{deck_id}")
def get_deck(deck_id: str, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    return _deck_to_dict(d)


@router.put("/decks/{deck_id}")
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
    d.updated_at = datetime.now(UTC)
    db.commit()
    return {"id": d.id, "name": d.name, "updated": True}


@router.delete("/decks/{deck_id}")
def delete_deck(deck_id: str, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    # Also remove versions
    db.query(DeckVersionDB).filter(DeckVersionDB.deck_id == deck_id).delete()
    db.delete(d)
    db.commit()
    return {"deleted": True}


@router.get("/decks/{deck_id}/export")
def export_deck(deck_id: str, db: Session = Depends(get_db)):
    d = db.query(DeckDB).filter(DeckDB.id == deck_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Deck not found")
    return JSONResponse(
        content=_deck_to_dict(d),
        headers={"Content-Disposition": f'attachment; filename="{d.name}.json"'},
    )


@router.post("/decks/import")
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

@router.get("/decks/{deck_id}/versions")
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


@router.post("/decks/{deck_id}/versions", status_code=201)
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


@router.post("/decks/{deck_id}/versions/{version_id}/restore")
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
    d.updated_at = datetime.now(UTC)
    db.commit()
    return {"restored": True, "version_id": version_id}


@router.delete("/decks/{deck_id}/versions/{version_id}")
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