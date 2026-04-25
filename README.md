<div align="center">

<img src="docs/screenshots/pagina_inicial.jpeg" alt="DeckSmith TCG" width="100%" />

# ⚔ DeckSmith TCG

**Construa, analise e refine seus decks de cartas colecionáveis.**  
Interface forjada para jogadores sérios de Magic: The Gathering, Yu-Gi-Oh! e Flesh and Blood.

[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://docker.com)

</div>

---

## ✨ Funcionalidades

- 🃏 **Busca de cartas** em tempo real via Scryfall (Magic) e YGOProDeck (Yu-Gi-Oh!)
- 🖼️ **Thumbnails oficiais** das cartas diretamente das APIs
- 📊 **Análise automática** — curva de mana, distribuição de tipos, dicas por formato
- 💾 **Salvar decks** localmente com backend Python/FastAPI + PostgreSQL
- ⏱️ **Histórico de versões** — snapshots automáticos a cada save + versões nomeadas manuais com restore
- 📤 **Export múltiplo** — JSON, Markdown para IA, formato Moxfield/TappedOut (copiar ou `.txt`)
- 📥 **Import JSON** — importe decks com um clique pelo navbar
- 🤖 **Export para IA** — gere um `.md` completo do deck para colar no Claude, ChatGPT etc.

---

## 📸 Screenshots

### Página Inicial

<img src="docs/screenshots/pagina_inicial.jpeg" alt="Página Inicial" width="100%" />

> Escolha seu jogo — Magic: The Gathering, Yu-Gi-Oh! ou Flesh and Blood — e comece a construir.

---

### Builder de Decks

<img src="docs/screenshots/builder.jpeg" alt="Builder de Decks" width="100%" />

> Interface em 3 colunas: busca de cartas à esquerda, área central e gerenciamento do deck à direita com curva de mana e dicas em tempo real.

---

### Meus Decks

<img src="docs/screenshots/meus_decks.jpeg" alt="Meus Decks" width="100%" />

> Biblioteca pessoal com filtro por jogo, data de edição e ações rápidas de export e delete.

---

### Criação de Deck

<img src="docs/screenshots/criacao_de_deck.jpeg" alt="Criação de Deck" width="100%" />

> Modal de criação com seleção de jogo, formato (Standard, Modern, Commander...) e descrição da estratégia.

---

## 🚀 Como Rodar

### Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado e rodando
- Git

### Subir com Docker (recomendado)

```bash
# 1. Clone o repositório
git clone https://github.com/SEU_USER/decksmith-tcg.git
cd decksmith-tcg

# 2. Suba todos os serviços (PostgreSQL + Backend + Frontend)
docker compose up --build -d

# 3. Acesse
#  App:       http://localhost:3000
#  API Docs:  http://localhost:8000/docs
```

### Desenvolvimento local (sem Docker)

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (outro terminal)
cd frontend
npm install
npm run dev
# Acesse: http://localhost:5173
```

> Em dev, o Vite faz proxy de `/api` → `localhost:8000` automaticamente — sem CORS.

---

## 🏗️ Arquitetura

```
decksmith-tcg/
├── backend/
│   ├── main.py            # FastAPI: rotas, models, versioning
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/    # Layout, CardItem, SearchPanel, DeckPanel, NewDeckModal
│   │   ├── pages/         # HomePage, BuilderPage, DecksPage
│   │   ├── store/         # Zustand global state
│   │   └── utils/         # Análise de deck, stats, formatos
│   ├── Dockerfile
│   └── nginx.conf
├── docs/
│   └── screenshots/       # Imagens deste README
├── docker-compose.yml     # PostgreSQL + Backend + Frontend
└── CLAUDE.md              # Documentação técnica completa
```

---

## 🔌 APIs Utilizadas

| Jogo | API | Autenticação |
|------|-----|-------------|
| Magic: The Gathering | [Scryfall](https://scryfall.com/docs/api) | Nenhuma |
| Yu-Gi-Oh! | [YGOProDeck](https://ygoprodeck.com/api-guide/) | Nenhuma |
| Flesh and Blood | Manual / JSON import | — |

---

## 📤 Formatos de Export

| Formato | Uso |
|---------|-----|
| `.json` | Backup / import no próprio DeckSmith |
| `.md` | Colar em IA (Claude, ChatGPT) para análise |
| `.txt` | Import direto no [Moxfield](https://moxfield.com) e [TappedOut](https://tappedout.net) |

---

## ⏱️ Histórico de Versões

O DeckSmith mantém um histórico automático do seu deck:

- **Auto-snapshot** criado a cada vez que você salva (mantém os 10 mais recentes)
- **Versão nomeada** — dê um nome significativo ao estado atual ("Pré-torneio", "v2 com remoções")
- **Restore** — volte a qualquer versão anterior (o estado atual é salvo antes de restaurar)

Acesse pelo botão `⏱` no painel do deck.

---

## ☁️ Expor via Cloudflare Tunnel

Para acessar de fora da sua rede local sem abrir portas:

```bash
# Instalar cloudflared
brew install cloudflare/cloudflare/cloudflared   # macOS
# Linux: ver https://github.com/cloudflare/cloudflared/releases

cloudflared tunnel login
cloudflared tunnel create decksmith-tcg
cloudflared tunnel route dns decksmith-tcg decksmith.seudominio.com
cloudflared tunnel run decksmith-tcg
```

Veja a configuração completa no [`CLAUDE.md`](CLAUDE.md#-deploy-via-cloudflare-tunnel).

---

## 🛣️ Roadmap

- [x] Builder visual com busca em tempo real
- [x] Análise automática de deck (curva de mana, dicas por formato)
- [x] Histórico de versões com restore
- [x] Export JSON, Markdown e Moxfield/TappedOut
- [x] PostgreSQL com volumes Docker nomeados
- [ ] Suporte completo a Flesh and Blood via API
- [ ] Filtros avançados (cor, tipo, CMC, raridade)
- [ ] Modo playtesting (shuffle + draw)
- [ ] Autenticação de usuários

---

## 📄 Documentação Técnica

Para detalhes sobre a arquitetura, decisões de design, banco de dados e como estender o projeto, consulte o [`CLAUDE.md`](CLAUDE.md). Esse arquivo foi pensado para ser usado como contexto em conversas com IAs para dar continuidade ao desenvolvimento.

---

<div align="center">

**DeckSmith TCG** · Feito com ⚔ para jogadores de TCG

</div>
