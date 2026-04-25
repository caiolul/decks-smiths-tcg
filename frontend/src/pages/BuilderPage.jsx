import { useState } from 'react'
import { Plus, ChevronLeft, ChevronRight, Gamepad2 } from 'lucide-react'
import { useStore } from '../store/useStore.js'
import SearchPanel from '../components/SearchPanel.jsx'
import DeckPanel from '../components/DeckPanel.jsx'
import NewDeckModal from '../components/NewDeckModal.jsx'

const GAME_TABS = [
  { id: 'magic', label: 'Magic', icon: '✦', badge: 'game-badge-magic' },
  { id: 'yugioh', label: 'Yu-Gi-Oh!', icon: '★', badge: 'game-badge-yugioh' },
  { id: 'fab', label: 'FaB', icon: '⚔', badge: 'game-badge-fab' },
]

export default function BuilderPage() {
  const { activeGame, setActiveGame, currentDeck, sidebarOpen, setSidebarOpen } = useStore()
  const [showNewDeck, setShowNewDeck] = useState(false)

  return (
    <div className="h-[calc(100vh-3.5rem)] flex overflow-hidden">
      {/* Left panel – Search */}
      <div className={`flex flex-col border-r border-forge-border bg-forge-surface transition-all duration-300 ${sidebarOpen ? 'w-72' : 'w-0 overflow-hidden'}`}>
        {/* Game tabs */}
        <div className="flex border-b border-forge-border shrink-0">
          {GAME_TABS.map(g => (
            <button
              key={g.id}
              onClick={() => setActiveGame(g.id)}
              className={`flex-1 py-2.5 text-xs font-heading flex items-center justify-center gap-1.5 transition-colors border-b-2 ${
                activeGame === g.id
                  ? 'text-forge-accent border-forge-accent bg-forge-accent/5'
                  : 'text-gray-500 border-transparent hover:text-gray-300'
              }`}
            >
              <span>{g.icon}</span> {g.label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-hidden flex flex-col">
          <SearchPanel />
        </div>
      </div>

      {/* Toggle sidebar button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="self-center w-5 h-12 bg-forge-surface border border-forge-border rounded-r-lg flex items-center justify-center hover:bg-forge-border/50 transition-colors shrink-0 z-10"
      >
        {sidebarOpen ? <ChevronLeft className="w-3 h-3 text-gray-500" /> : <ChevronRight className="w-3 h-3 text-gray-500" />}
      </button>

      {/* Center – Welcome or future canvas */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {!currentDeck ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="forge-panel p-10 max-w-sm">
              <Gamepad2 className="w-12 h-12 text-forge-accent/40 mx-auto mb-4" />
              <h2 className="font-heading text-xl text-gray-200 mb-2">Nenhum deck selecionado</h2>
              <p className="text-sm text-gray-500 mb-6">Crie um novo deck ou carregue um existente para começar a construir.</p>
              <button onClick={() => setShowNewDeck(true)} className="forge-btn-gold flex items-center gap-2 mx-auto">
                <Plus className="w-4 h-4" /> Novo Deck
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6">
            <div className="forge-panel p-6 max-w-md text-center w-full">
              <div className="text-4xl mb-3 opacity-30">
                {currentDeck.game === 'magic' ? '✦' : currentDeck.game === 'yugioh' ? '★' : '⚔'}
              </div>
              <h3 className="font-heading text-lg text-gray-200 mb-1">{currentDeck.name}</h3>
              <p className="text-sm text-gray-500 mb-2">
                {currentDeck.cards.reduce((s, c) => s + (c.qty || 1), 0)} cartas no deck
              </p>
              {currentDeck.description && (
                <p className="text-sm text-gray-600 italic border-t border-forge-border pt-3 mt-3">{currentDeck.description}</p>
              )}
              <p className="text-xs text-gray-700 mt-4">← Busque cartas à esquerda e adicione ao deck → Veja e gerencie à direita</p>
            </div>
          </div>
        )}
      </div>

      {/* Right panel – Deck */}
      <div className="w-72 border-l border-forge-border bg-forge-surface flex flex-col">
        <div className="p-3 border-b border-forge-border flex items-center justify-between shrink-0">
          <span className="text-xs font-heading text-gray-400">Deck Atual</span>
          <button
            onClick={() => setShowNewDeck(true)}
            className="flex items-center gap-1 text-xs text-forge-accent hover:text-forge-gold transition-colors font-heading"
          >
            <Plus className="w-3 h-3" /> Novo
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          <DeckPanel />
        </div>
      </div>

      {showNewDeck && <NewDeckModal onClose={() => setShowNewDeck(false)} />}
    </div>
  )
}
