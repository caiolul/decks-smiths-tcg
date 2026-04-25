# DeckSmith TCG — Documentação Completa

> **Arquivo de contexto para uso futuro com Claude ou qualquer LLM.**
> Este documento descreve a arquitetura, decisões técnicas e passo a passo de setup do projeto DeckSmith TCG.

---

## 📋 Visão Geral

**DeckSmith TCG** é uma aplicação web full-stack para construção de decks de card games (Magic: The Gathering, Yu-Gi-Oh! e Flesh and Blood). Permite buscar cartas via APIs públicas, montar decks, receber dicas automáticas, salvar/exportar em JSON, exportar para Moxfield/TappedOut e gerar Markdown para análise por IAs. Inclui histórico de versões.

**Nome anterior:** DeckForge (renomeado na v2 por conflito de nome).

---

## 🏗️ Arquitetura

```
decksmith-tcg/          (pasta raiz — antes: deckforge/)
├── backend/
│   ├── main.py            # FastAPI: rotas, models, versioning
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css          # Tailwind + design tokens
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── CardItem.jsx   # Card visual com hover
│   │   │   ├── SearchPanel.jsx
│   │   │   ├── DeckPanel.jsx  # JSON, MD, Moxfield/TappedOut, Versioning
│   │   │   └── NewDeckModal.jsx
│   │   ├── pages/
│   │   │   ├── HomePage.jsx
│   │   │   ├── BuilderPage.jsx
│   │   │   └── DecksPage.jsx
│   │   ├── store/useStore.js
│   │   └── utils/deckUtils.js
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── docker-compose.yml
├── data/                  # SQLite DB (criado automaticamente)
└── CLAUDE.md
```

---

## 🔧 Stack Técnica

| Camada | Tecnologia | Motivo |
|--------|-----------|--------|
| Backend | Python 3.12 + FastAPI | Async, tipagem, OpenAPI automático |
| ORM | SQLAlchemy 2.0 | Suporta SQLite e Postgres |
| Database | SQLite (default) | Zero config local |
| HTTP Client | httpx (async) | Async nativo para APIs externas |
| Frontend | React 18 + Vite | Build rápido, hot reload |
| Estado | Zustand | Simples, sem boilerplate |
| Estilo | TailwindCSS + CSS custom | Tokens de design personalizados |
| Data Fetching | TanStack Query | Cache, loading states |
| Container | Docker + nginx | Deploy isolado |

---

## 🌐 APIs Externas

### Magic: The Gathering — Scryfall
- **Busca**: `GET /cards/search?q={query}`
- Sem autenticação. Rate limit: ~10 req/s.
- Retorna imagens via `image_uris.normal` e `image_uris.small`.

### Yu-Gi-Oh! — YGOProDeck
- **Busca**: `GET /cardinfo.php?fname={query}&num=20&offset={offset}`
- Sem autenticação. Gratuita.
- Sem autenticação. Gratuita.

---


---

## 📄 Export Markdown para IA

O botão `📄` (ícone FileText) no DeckPanel gera um arquivo `.md` estruturado para análise por IA.

**O arquivo inclui:**
- Informações gerais do deck (nome, jogo, formato, total)
- Estatísticas: curva de mana (Magic) ou distribuição por tipo (YGO)
- Dicas automáticas do DeckSmith
- Lista completa de cartas agrupadas por tipo com oracle text/desc
- Instruções prontas para perguntar à IA

**Nome do arquivo:** `{nome_do_deck}_analise.md`

**Como usar:** exporte o MD → cole numa conversa com Claude, ChatGPT etc. → faça perguntas sobre o deck.

---

## 🗄️ Banco de Dados

### Tabela `decks`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | String (UUID) | PK |
| name | String | Nome do deck |
| game | String | `magic`, `yugioh`, ou `fab` |
| format | String | Standard, Modern, Commander... |
| description | Text | Descrição livre |
| cards | Text (JSON) | Array de cards serializado |
| created_at | DateTime | Criação |
| updated_at | DateTime | Última edição |

### Tabela `deck_versions`

| Coluna | Tipo | Descrição |
|--------|------|---------- |
| id | String (UUID) | PK |
| deck_id | String | FK → decks.id |
| label | String | Nome manual (null = auto) |
| cards | Text (JSON) | Snapshot das cartas |
| auto | Integer | 1 = automático, 0 = manual |
| created_at | DateTime | Data do snapshot |

Auto-snapshots são criados a cada PUT e purgados para manter apenas os 10 mais recentes.


---

## 🚀 Setup Local com Docker

```bash
# 1. Clone
git clone https://github.com/SEU_USER/decksmith-tcg.git
cd decksmith-tcg

# 2. Suba
docker compose up --build -d

# Frontend: http://localhost:3000
# API:      http://localhost:8000
# Docs:     http://localhost:8000/docs
```

### Desenvolvimento sem Docker

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend
cd frontend
npm install && npm run dev
# http://localhost:5173
```

---

## ☁️ Deploy via Cloudflare Tunnel

```bash
# Instalar cloudflared
brew install cloudflare/cloudflare/cloudflared  # macOS
# Linux: baixar .deb em github.com/cloudflare/cloudflared/releases

cloudflared tunnel login
cloudflared tunnel create decksmith-tcg
```

**`~/.cloudflared/config.yml`:**
```yaml
tunnel: SEU-TUNNEL-ID
credentials-file: /root/.cloudflared/SEU-TUNNEL-ID.json

ingress:
  - hostname: decksmith.seudominio.com
    service: http://localhost:3000
  - service: http_status:404
```

```bash
cloudflared tunnel route dns decksmith-tcg decksmith.seudominio.com
cloudflared tunnel run decksmith-tcg
# ou como serviço: sudo cloudflared service install
```

---

## 🎨 Sistema de Design

### Paleta

| Token | Hex | Uso |
|-------|-----|-----|
| `forge-bg` | `#0a0a0f` | Fundo principal |
| `forge-surface` | `#111118` | Painéis |
| `forge-card` | `#16161f` | Cards |
| `forge-border` | `#2a2a3a` | Bordas |
| `forge-accent` | `#c8a96e` | Dourado primário |
| `forge-gold` | `#e8c97e` | Hover do acento |
| `forge-ember` | `#e05c2a` | Ações destrutivas |
| `forge-divine` | `#4a9eff` | Magic/azul |

### Tipografia
- **Cinzel Decorative** — Logo
- **Cinzel** — Headings, botões
- **Crimson Pro** — Corpo
- **JetBrains Mono** — Dados técnicos

---

## 🔍 Análise de Deck (deckUtils.js)

`analyzeDeck(deck)` → array de `{ type, icon, msg }`.

**Magic:** total cards, terrenos (22-24 ideal), CMC alto, cores (≥4 = aviso), remoções.
**YuGiOh:** total (40-60), monstros (18-24 ideal), armadilhas, triplicatas.

`getDeckStats(deck)` → curva de mana (Magic) ou distribuição por tipo (YGO).

Ambas as funções são usadas tanto no DeckPanel (UI) quanto na geração do Markdown para IA.

---

## 🛣️ Roadmap

- [x] Deck versioning (histórico de versões com restore)
- [ ] FaB via fabdb.net API
- [ ] Filtros avançados (cor, tipo, CMC, raridade)
- [ ] Modo playtesting (shuffle + draw)
- [ ] Autenticação JWT
- [x] Export para Moxfield / TappedOut (txt copy+download)
- [x] PostgreSQL com volumes Docker nomeados

---

## 🐛 Troubleshooting

```bash
# Ver logs
docker logs decksmith-api
docker logs decksmith-ui

# Testar API
curl http://localhost:8000/health

# Reset DB
rm data/decksmith.db && docker compose restart backend

```

---

## 📝 Contexto para LLMs

- **Backend**: único arquivo `main.py` — FastAPI + SQLAlchemy + httpx
- **Versioning**: auto-snapshot a cada PUT (retém 10); POST manual nomeado; POST restore (snapshot antes de restaurar)
- **Export Moxfield/TappedOut**: `generateTextExport()` em `DeckPanel.jsx`, formato `QTY NAME` por linha
- **Export MD**: `generateDeckMarkdown()` em `DeckPanel.jsx`, 100% frontend, sem chamada de API
- **Análise de deck**: frontend puro em `deckUtils.js`
- **Proxy Vite** (`/api → :8000`) elimina CORS em dev; nginx faz o mesmo em prod
- **DB padrão**: PostgreSQL via docker-compose (volume `decksmith_pgdata`); para SQLite trocar `DATABASE_URL` e remover serviço `db`

---

## 📦 Import/Export

| Ação | Como |
|------|------|
| Export JSON | Botão `⬇` no DeckPanel ou página Decks |
| Export Markdown IA | Botão `📄` no DeckPanel |
| Export Moxfield/TappedOut | Botão `📋` no DeckPanel → copiar ou baixar .txt |
| Salvar versão nomeada | Botão `⏱` no DeckPanel → painel de histórico |
| Restaurar versão | Painel de histórico → botão restore |
| Import JSON | Botão "Importar" no navbar |
| Import via API | `POST /api/decks/import` com JSON no body |

---

*DeckSmith TCG v3.0.0 · Gerado por Claude Sonnet*
