from fastapi import HTTPException,APIRouter
import httpx
from utils.utils import _parse_magic_card


router = APIRouter()
@router.get("/magic/search")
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


@router.get("/magic/card/{card_id}")
async def get_magic_card(card_id: str):
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(f"https://api.scryfall.com/cards/{card_id}", timeout=10)
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            raise HTTPException(status_code=502, detail=str(e))
