import json
from sqlalchemy.orm import Session
from database.models import DeckDB, DeckVersionDB
import uuid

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
