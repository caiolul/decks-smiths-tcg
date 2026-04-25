# DeckForge — Documentação Completa

> **Arquivo de contexto para uso futuro com Claude ou qualquer LLM.**  
> Este documento descreve a arquitetura, decisões técnicas e passo a passo de setup do projeto DeckForge.

---

## 📋 Visão Geral

**DeckForge** é uma aplicação web full-stack para construção de decks de card games (Magic: The Gathering, Yu-Gi-Oh! e Flesh and Blood). Permite buscar cartas via APIs públicas, montar decks visualmente, receber dicas automáticas, e salvar/exportar os decks em JSON.

---

## 🏗️ Arquitetura

```
deckforge/
├── backend/               # Python / FastAPI
│   ├── main.py            # App principal, rotas, models
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/              # React + Vite + TailwindCSS
│   ├── src/
│   │   ├── App.jsx            # Roteador principal
│   │   ├── main.jsx           # Entry point
│   │   ├── index.css          # Global styles + Tailwind
│   │   ├── components/
│   │   │   ├── Layout.jsx     # Navbar + wrapper
│   │   │   ├── CardItem.jsx   # Card visual com hover
│   │   │   ├── SearchPanel.jsx # Busca com debounce
│   │   │   ├── DeckPanel.jsx  # Deck list + stats + dicas
│   │   │   └── NewDeckModal.jsx # Modal de criação
│   │   ├── pages/
│   │   │   ├── HomePage.jsx   # Landing + seleção de jogo
│   │   │   ├── BuilderPage.jsx # Layout 3 colunas do builder
│   │   │   └── DecksPage.jsx  # Biblioteca de decks
│   │   ├── store/
│   │   │   └── useStore.js    # Zustand global state
│   │   └── utils/
│   │       └── deckUtils.js   # Análise de deck + dicas
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── docker-compose.yml
├── data/                  # SQLite database (criado automaticamente)
└── CLAUDE.md              # Este arquivo
```

---

## 🔧 Stack Técnica

| Camada | Tecnologia | Motivo |
|--------|-----------|--------|
| Backend | Python 3.12 + FastAPI | Async, tipagem, OpenAPI automático, fácil de alterar |
| ORM | SQLAlchemy 2.0 | Padrão Python, suporta SQLite e Postgres |
| Database | SQLite (default) | Zero config local; swap fácil para Postgres |
| HTTP Client | httpx (async) | Async nativo para chamadas às APIs externas |
| Frontend | React 18 + Vite | Build rápido, hot reload, ecosystem maduro |
| Estado Global | Zustand | Simples, sem boilerplate de Redux |
| Estilo | TailwindCSS + CSS custom | Utilitários rápidos + tokens de design personalizados |
| Animações | Framer Motion | Disponível, usado onde necessário |
| Data Fetching | TanStack Query | Cache, loading states, invalidation automática |
| Container | Docker + nginx | Isolamento, deploy fácil |

---

## 🌐 APIs Externas

### Magic: The Gathering — Scryfall
- **Base URL**: `https://api.scryfall.com`
- **Busca**: `GET /cards/search?q={query}&page={page}`
- **Detalhes**: `GET /cards/{id}`
- **Sem autenticação**, rate limit gentil (10 req/s)
- Retorna `image_uris.normal` e `image_uris.small` para thumbnails
- Cards com dois faces (`card_faces`) têm imagens dentro de cada face

### Yu-Gi-Oh! — YGOProDeck
- **Base URL**: `https://db.ygoprodeck.com/api/v7`
- **Busca**: `GET /cardinfo.php?fname={query}&num=20&offset={offset}`
- **Detalhes**: `GET /cardinfo.php?id={id}`
- **Sem autenticação**, gratuita
- Retorna `card_images[].image_url` e `image_url_small`

### Flesh and Blood
- Atualmente sem API pública robusta. Cards são inseridos manualmente.
- Suporte futuro via [FaB DB](https://fabdb.net/api) quando disponível.

---

## 🗄️ Banco de Dados

### Tabela `decks`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | String (UUID) | PK |
| name | String | Nome do deck |
| game | String | `magic`, `yugioh`, ou `fab` |
| format | String | Opcional: Standard, Modern, Commander... |
| description | Text | Descrição livre |
| cards | Text (JSON) | Array de cards serializado como JSON string |
| created_at | DateTime | Criação |
| updated_at | DateTime | Última edição |

**Estrutura do JSON de cards (exemplo Magic):**
```json
[
  {
    "id": "scryfall-uuid",
    "name": "Lightning Bolt",
    "game": "magic",
    "mana_cost": "{R}",
    "type_line": "Instant",
    "oracle_text": "Lightning Bolt deals 3 damage...",
    "cmc": 1,
    "colors": ["R"],
    "rarity": "common",
    "image": "https://...",
    "image_small": "https://...",
    "qty": 4
  }
]
```

---

## 🚀 Setup Local com Docker

### Pré-requisitos
- Docker Desktop instalado e rodando
- Git

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/SEU_USER/deckforge.git
cd deckforge

# 2. Suba os containers
docker compose up --build -d

# 3. Acesse
# Frontend: http://localhost:3000
# API:      http://localhost:8000
# Docs API: http://localhost:8000/docs
```

### Para desenvolvimento (sem Docker)

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (outro terminal)
cd frontend
npm install
npm run dev
# Acesse: http://localhost:5173
```

---

## ☁️ Deploy via Cloudflare Tunnel

Para expor a aplicação local na internet via túnel Cloudflare (sem abrir portas):

### 1. Instalar cloudflared

```bash
# macOS
brew install cloudflare/cloudflare/cloudflared

# Linux
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb -o cloudflared.deb
sudo dpkg -i cloudflared.deb
```

### 2. Autenticar
```bash
cloudflared tunnel login
```

### 3. Criar o túnel
```bash
cloudflared tunnel create deckforge
```

### 4. Configurar `~/.cloudflared/config.yml`
```yaml
tunnel: SEU-TUNNEL-ID
credentials-file: /root/.cloudflared/SEU-TUNNEL-ID.json

ingress:
  - hostname: deckforge.seudominio.com
    service: http://localhost:3000
  - service: http_status:404
```

### 5. Adicionar DNS no painel Cloudflare
```bash
cloudflared tunnel route dns deckforge deckforge.seudominio.com
```

### 6. Rodar o túnel
```bash
# Temporário
cloudflared tunnel run deckforge

# Como serviço systemd (Linux)
sudo cloudflared service install
sudo systemctl start cloudflared
```

---

## 🔁 Trocar SQLite por PostgreSQL

1. Mude `docker-compose.yml` para incluir um serviço Postgres:
```yaml
db:
  image: postgres:16-alpine
  environment:
    POSTGRES_DB: deckforge
    POSTGRES_USER: forge
    POSTGRES_PASSWORD: forgepass
  volumes:
    - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

2. Atualize a variável de ambiente no backend:
```yaml
environment:
  - DATABASE_URL=postgresql://forge:forgepass@db:5432/deckforge
```

3. Adicione `psycopg2-binary` ao `requirements.txt`.

---

## 📦 Import/Export de Decks

### Exportar
- Via UI: botão **Download** no deck panel ou na página de decks
- Via API: `GET /api/decks/{id}/export`

### Importar
- Via UI: botão **Importar** no navbar (aceita `.json`)
- Via API: `POST /api/decks/import` com o JSON no body

**Formato esperado do JSON:**
```json
{
  "name": "Mono Red Burn",
  "game": "magic",
  "format": "Modern",
  "description": "Deck agressivo de queima rápida",
  "cards": [ ... ]
}
```

---

## 🎨 Sistema de Design

### Paleta de cores (CSS variables via Tailwind)

| Token | Hex | Uso |
|-------|-----|-----|
| `forge-bg` | `#0a0a0f` | Fundo principal |
| `forge-surface` | `#111118` | Painéis de background |
| `forge-card` | `#16161f` | Cards e containers |
| `forge-border` | `#2a2a3a` | Bordas |
| `forge-accent` | `#c8a96e` | Cor primária (dourado) |
| `forge-gold` | `#e8c97e` | Hover do acento |
| `forge-ember` | `#e05c2a` | Ações destrutivas |
| `forge-arcane` | `#7c5cbf` | Elementos mágicos |
| `forge-divine` | `#4a9eff` | Magic/azul |

### Tipografia

| Família | Uso | Google Fonts |
|---------|-----|-------------|
| Cinzel Decorative | Logo / títulos principais | `Cinzel+Decorative` |
| Cinzel | Headings, botões, labels | `Cinzel` |
| Crimson Pro | Corpo de texto | `Crimson+Pro` |
| JetBrains Mono | Dados técnicos (CMC, qty) | `JetBrains+Mono` |

---

## 🔍 Análise de Deck (deckUtils.js)

A função `analyzeDeck(deck)` analisa o deck e retorna um array de dicas com os campos:

```js
{ type: 'warning' | 'info' | 'success', icon: '⚠️', msg: 'Texto da dica' }
```

**Magic — regras verificadas:**
- Total de cards < 60 ou > 60
- Número de terrenos (ideal: 22-24)
- CMC alto (≥ 5) em excesso
- Número de cores (≥ 4 cores = aviso de mana)
- Presença de remoções

**Yu-Gi-Oh! — regras verificadas:**
- Total < 40 ou > 60
- Quantidade de monstros (ideal: 18-24)
- Excesso de armadilhas
- Cartas em triplicata em excesso

---

## 🛣️ Roadmap / Próximas Features

- [ ] Suporte completo a Flesh and Blood via FaB DB API
- [ ] Visualização de deck em grid (modo "coleção")
- [ ] Filtros avançados na busca (por cor, tipo, CMC, raridade)
- [ ] Comparação de decks
- [ ] Modo "playtesting" simples (shuffle + draw)
- [ ] Autenticação de usuários (JWT)
- [ ] Export para TappedOut, Moxfield, etc.
- [ ] Suporte a PostgreSQL com volumes Docker nomeados
- [ ] Deck versioning (histórico de alterações)

---

## 🐛 Troubleshooting

**Backend não conecta:**
```bash
docker logs deckforge-api
```

**Frontend com erro 502 na API:**
Verifique se o backend está rodando: `curl http://localhost:8000/health`

**Cards sem imagem:**
As APIs externas podem ter instabilidade. O componente `CardItem` tem fallback visual.

**Banco de dados corrompido:**
```bash
rm data/deckforge.db
docker compose restart backend
```

---

## 📝 Contexto para LLMs

Se você está lendo este arquivo como contexto de uma conversa:

- O **backend** é um arquivo único `main.py` com FastAPI + SQLAlchemy + httpx
- O **frontend** é React com Zustand para estado e TanStack Query para fetching
- Os **decks são salvos localmente** via API REST no backend
- As **cartas não são salvas** no DB — apenas referenciadas no JSON do deck
- O **proxy do Vite** (`/api → http://localhost:8000`) elimina CORS em dev
- Em produção, o **nginx** faz o proxy `/api/ → backend:8000/api/`
- A **análise de deck** é puramente frontend em `deckUtils.js`, sem chamada de API

---

*Gerado por Claude Sonnet · DeckForge v1.0.0*
