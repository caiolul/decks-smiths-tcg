from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.api_magic import router as router_magic
from routes.api_yugioh import router as router_yugioh
from routes.decks import router as router_deck

app = FastAPI(title="DeckSmith TCG API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── HEALTH ───────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "DeckSmith TCG API running", "version": "3.0.0"}

@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(
    router_deck,
    prefix="/api",
    tags=["decks"],
)
app.include_router(
    router_yugioh,
    prefix="/api",
    tags=["yugioh"],
)
app.include_router(
   router_magic,
    prefix="/api",
    tags=["magic"],
)