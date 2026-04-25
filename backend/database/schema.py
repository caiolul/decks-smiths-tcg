from pydantic import BaseModel
from typing import Optional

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