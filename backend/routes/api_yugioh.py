from fastapi import HTTPException,APIRouter
import httpx

router = APIRouter()

# ─── YUGIOH ───────────────────────────────────────────────────────────────────
@router.get("/yugioh/search")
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


@router.get("/yugioh/card/{card_id}")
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