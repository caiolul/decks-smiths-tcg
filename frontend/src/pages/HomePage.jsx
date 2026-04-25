import { useNavigate } from 'react-router-dom'
import { Swords, Zap, Library, Download, Upload, ChevronRight } from 'lucide-react'
import { useStore } from '../store/useStore.js'

const GAMES = [
  {
    id: 'magic',
    name: 'Magic: The Gathering',
    badge: 'game-badge-magic',
    color: 'from-blue-900/30 to-forge-card',
    border: 'border-blue-800/30 hover:border-blue-600/50',
    glow: 'hover:shadow-[0_0_30px_rgba(74,158,255,0.15)]',
    icon: '✦',
    desc: 'Construa decks com suporte à Scryfall API, análise de curva de mana e dicas por formato.',
  },
  {
    id: 'yugioh',
    name: 'Yu-Gi-Oh!',
    badge: 'game-badge-yugioh',
    color: 'from-yellow-900/30 to-forge-card',
    border: 'border-yellow-800/30 hover:border-yellow-600/50',
    glow: 'hover:shadow-[0_0_30px_rgba(234,179,8,0.15)]',
    icon: '★',
    desc: 'Monte suas estratégias com dados da YGOProDeck, incluindo arte oficial das cartas.',
  },
  {
    id: 'fab',
    name: 'Flesh and Blood',
    badge: 'game-badge-fab',
    color: 'from-red-900/20 to-forge-card',
    border: 'border-red-800/30 hover:border-red-600/50',
    glow: 'hover:shadow-[0_0_30px_rgba(224,92,42,0.15)]',
    icon: '⚔',
    desc: 'Crie decks manualmente para FaB. Suporte via JSON import/export.',
    comingSoon: false,
  },
]

const FEATURES = [
  { icon: Swords, title: 'Builder Visual', desc: 'Interface drag-and-drop para montar decks com visualização de cartas em tempo real.' },
  { icon: Zap, title: 'Análise de Deck', desc: 'Curva de mana, distribuição de tipos e dicas automáticas baseadas no formato escolhido.' },
  { icon: Library, title: 'Biblioteca Local', desc: 'Salve quantos decks quiser localmente via banco SQLite com backend Python/FastAPI.' },
  { icon: Download, title: 'Export/Import JSON', desc: 'Exporte seus decks como JSON para backup ou compartilhamento. Importe com um clique.' },
]

export default function HomePage() {
  const navigate = useNavigate()
  const { createNewDeck, setActiveGame } = useStore()

  const startDeck = (game) => {
    setActiveGame(game)
    navigate('/builder')
  }

  return (
    <div className="max-w-screen-xl mx-auto px-6 py-16">
      {/* Hero */}
      <div className="text-center mb-20">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-forge-accent/30 bg-forge-accent/5 text-forge-accent text-xs font-mono mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-forge-accent animate-pulse" />
          Builder · Scryfall · YGOProDeck
        </div>
        <h1 className="font-display text-5xl md:text-7xl text-forge-accent glow-text mb-4 leading-tight">
          DeckSmith TCG
        </h1>
        <p className="font-body text-xl text-gray-400 max-w-xl mx-auto leading-relaxed">
          Construa, analise e refine seus decks de cartas colecionáveis com uma interface forjada para jogadores sérios.
        </p>
        <div className="flex items-center justify-center gap-3 mt-8">
          <button onClick={() => navigate('/builder')} className="forge-btn-gold flex items-center gap-2">
            Começar a Construir <ChevronRight className="w-4 h-4" />
          </button>
          <button onClick={() => navigate('/decks')} className="forge-btn-ghost flex items-center gap-2">
            Ver Meus Decks
          </button>
        </div>
      </div>

      {/* Game Selection */}
      <div className="mb-20">
        <h2 className="font-heading text-2xl text-gray-200 text-center mb-8">Escolha seu Jogo</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {GAMES.map(g => (
            <button
              key={g.id}
              onClick={() => startDeck(g.id)}
              className={`forge-panel bg-gradient-to-br ${g.color} border ${g.border} ${g.glow} p-6 text-left transition-all duration-300 group cursor-pointer rounded-xl`}
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-3xl opacity-60 group-hover:opacity-100 transition-opacity">{g.icon}</span>
                <span className={g.badge}>{g.id === 'fab' ? 'FaB' : g.id === 'magic' ? 'MTG' : 'YGO'}</span>
              </div>
              <h3 className="font-heading text-lg text-gray-100 mb-2 group-hover:text-white transition-colors">{g.name}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{g.desc}</p>
              <div className="mt-4 flex items-center gap-1 text-xs text-gray-600 group-hover:text-forge-accent transition-colors font-mono">
                Criar Deck <ChevronRight className="w-3 h-3" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Features */}
      <div>
        <h2 className="font-heading text-2xl text-gray-200 text-center mb-8">Funcionalidades</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f, i) => (
            <div key={i} className="forge-panel p-5 group hover:border-forge-border/80 transition-colors">
              <f.icon className="w-6 h-6 text-forge-accent mb-3 group-hover:text-forge-gold transition-colors" />
              <h3 className="font-heading text-base text-gray-200 mb-1">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
