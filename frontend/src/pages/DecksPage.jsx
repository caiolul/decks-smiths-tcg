import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Edit3, Download, Library, Clock } from 'lucide-react'
import { useStore } from '../store/useStore.js'
import toast from 'react-hot-toast'
import { useState } from 'react'
import NewDeckModal from '../components/NewDeckModal.jsx'

async function fetchDecks(game) {
  const url = game ? `/api/decks?game=${game}` : '/api/decks'
  const res = await fetch(url)
  return res.json()
}

async function deleteDeck(id) {
  const res = await fetch(`/api/decks/${id}`, { method: 'DELETE' })
  return res.json()
}

const GAME_FILTER = [
  { id: '', label: 'Todos' },
  { id: 'magic', label: 'Magic', badge: 'game-badge-magic' },
  { id: 'yugioh', label: 'Yu-Gi-Oh!', badge: 'game-badge-yugioh' },
  { id: 'fab', label: 'FaB', badge: 'game-badge-fab' },
]

export default function DecksPage() {
  const navigate = useNavigate()
  const { setCurrentDeck, exportDeck } = useStore()
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState('')
  const [showNew, setShowNew] = useState(false)

  const { data: decks = [], isLoading } = useQuery({
    queryKey: ['decks', filter],
    queryFn: () => fetchDecks(filter),
  })

  const handleOpen = (deck) => {
    setCurrentDeck(deck)
    navigate('/builder')
  }

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('Deletar este deck?')) return
    await deleteDeck(id)
    queryClient.invalidateQueries({ queryKey: ['decks'] })
    toast.success('Deck deletado')
  }

  const handleExportDeck = (e, deck) => {
    e.stopPropagation()
    const blob = new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${deck.name}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const formatDate = (iso) => {
    if (!iso) return ''
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  return (
    <div className="max-w-screen-xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl text-gray-100">Meus Decks</h1>
          <p className="text-gray-500 mt-1">{decks.length} deck{decks.length !== 1 ? 's' : ''} salvos</p>
        </div>
        <button onClick={() => setShowNew(true)} className="forge-btn-gold flex items-center gap-2">
          <Plus className="w-4 h-4" /> Novo Deck
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-6">
        {GAME_FILTER.map(g => (
          <button
            key={g.id}
            onClick={() => setFilter(g.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-heading transition-all ${
              filter === g.id
                ? 'bg-forge-accent text-forge-bg'
                : 'border border-forge-border text-gray-500 hover:border-forge-accent/40 hover:text-gray-300'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="forge-panel p-5">
              <div className="h-4 shimmer rounded bg-forge-surface mb-3 w-3/4" />
              <div className="h-3 shimmer rounded bg-forge-surface mb-2 w-1/2" />
              <div className="h-3 shimmer rounded bg-forge-surface w-1/3" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && decks.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Library className="w-16 h-16 text-gray-700 mb-4" />
          <h3 className="font-heading text-xl text-gray-500 mb-2">Nenhum deck encontrado</h3>
          <p className="text-gray-600 text-sm mb-6">Crie seu primeiro deck para começar a construir sua coleção.</p>
          <button onClick={() => setShowNew(true)} className="forge-btn-gold flex items-center gap-2">
            <Plus className="w-4 h-4" /> Criar Deck
          </button>
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {decks.map(deck => {
          const total = deck.cards?.reduce((s, c) => s + (c.qty || 1), 0) || 0
          const gameIcon = deck.game === 'magic' ? '✦' : deck.game === 'yugioh' ? '★' : '⚔'
          return (
            <div
              key={deck.id}
              onClick={() => handleOpen(deck)}
              className="forge-panel p-5 cursor-pointer hover:border-forge-accent/30 transition-all duration-200 group hover:shadow-card-glow"
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-2xl opacity-40 group-hover:opacity-60 transition-opacity">{gameIcon}</span>
                <span className={`text-xs ${deck.game === 'magic' ? 'game-badge-magic' : deck.game === 'yugioh' ? 'game-badge-yugioh' : 'game-badge-fab'}`}>
                  {total} cartas
                </span>
              </div>
              <h3 className="font-heading text-base text-gray-100 mb-1 group-hover:text-white transition-colors truncate">{deck.name}</h3>
              {deck.format && <p className="text-xs text-gray-500 mb-2">{deck.format}</p>}
              {deck.description && <p className="text-xs text-gray-600 mb-3 line-clamp-2 italic">{deck.description}</p>}

              <div className="flex items-center justify-between mt-auto pt-3 border-t border-forge-border/50">
                <div className="flex items-center gap-1 text-xs text-gray-700">
                  <Clock className="w-3 h-3" />
                  {formatDate(deck.updated_at)}
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleExportDeck(e, deck)}
                    className="w-7 h-7 rounded hover:bg-forge-surface flex items-center justify-center transition-colors"
                    title="Exportar JSON"
                  >
                    <Download className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                  <button
                    onClick={(e) => handleDelete(e, deck.id)}
                    className="w-7 h-7 rounded hover:bg-red-900/20 flex items-center justify-center transition-colors"
                    title="Deletar"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-500/50 hover:text-red-400" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {showNew && <NewDeckModal onClose={() => { setShowNew(false); queryClient.invalidateQueries({ queryKey: ['decks'] }) }} />}
    </div>
  )
}
