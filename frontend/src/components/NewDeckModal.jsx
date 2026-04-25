import { useState } from 'react'
import { X } from 'lucide-react'
import { useStore } from '../store/useStore.js'
import { MAGIC_FORMATS, YUGIOH_FORMATS, FAB_FORMATS } from '../utils/deckUtils.js'

const GAMES = [
  { id: 'magic', label: 'Magic: The Gathering', icon: '✦', badge: 'game-badge-magic' },
  { id: 'yugioh', label: 'Yu-Gi-Oh!', icon: '★', badge: 'game-badge-yugioh' },
  { id: 'fab', label: 'Flesh and Blood', icon: '⚔', badge: 'game-badge-fab' },
]

export default function NewDeckModal({ onClose }) {
  const { createNewDeck, setActiveGame } = useStore()
  const [game, setGame] = useState('magic')
  const [name, setName] = useState('')
  const [format, setFormat] = useState('')
  const [desc, setDesc] = useState('')

  const formats = game === 'magic' ? MAGIC_FORMATS : game === 'yugioh' ? YUGIOH_FORMATS : FAB_FORMATS

  const handleCreate = () => {
    if (!name.trim()) return
    setActiveGame(game)
    createNewDeck(name.trim(), game, format, desc)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-forge-bg/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="forge-panel w-full max-w-md p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-heading text-xl text-gray-100">Novo Deck</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-forge-surface flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Game selection */}
        <div className="mb-5">
          <label className="text-xs text-gray-500 font-heading mb-2 block">Jogo</label>
          <div className="grid grid-cols-3 gap-2">
            {GAMES.map(g => (
              <button
                key={g.id}
                onClick={() => { setGame(g.id); setFormat('') }}
                className={`p-3 rounded-lg border text-center transition-all ${game === g.id ? 'border-forge-accent bg-forge-accent/10' : 'border-forge-border hover:border-forge-border/80'}`}
              >
                <div className="text-xl mb-1 opacity-70">{g.icon}</div>
                <div className="text-xs font-heading text-gray-300 leading-tight">{g.label.split(':')[0]}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Name */}
        <div className="mb-4">
          <label className="text-xs text-gray-500 font-heading mb-1.5 block">Nome do Deck *</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Ex: Burn Moderno, Exodia Control..."
            className="w-full bg-forge-surface border border-forge-border rounded-lg px-3 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-forge-accent/50 transition-colors"
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
            autoFocus
          />
        </div>

        {/* Format */}
        <div className="mb-4">
          <label className="text-xs text-gray-500 font-heading mb-1.5 block">Formato (opcional)</label>
          <select
            value={format}
            onChange={e => setFormat(e.target.value)}
            className="w-full bg-forge-surface border border-forge-border rounded-lg px-3 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-forge-accent/50 transition-colors"
          >
            <option value="">Selecionar formato...</option>
            {formats.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>

        {/* Description */}
        <div className="mb-6">
          <label className="text-xs text-gray-500 font-heading mb-1.5 block">Descrição (opcional)</label>
          <textarea
            value={desc}
            onChange={e => setDesc(e.target.value)}
            placeholder="Estratégia principal do deck..."
            rows={2}
            className="w-full bg-forge-surface border border-forge-border rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-forge-accent/50 transition-colors resize-none"
          />
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="forge-btn-ghost flex-1">Cancelar</button>
          <button onClick={handleCreate} disabled={!name.trim()} className="forge-btn-gold flex-1 disabled:opacity-40 disabled:cursor-not-allowed">
            Criar Deck
          </button>
        </div>
      </div>
    </div>
  )
}
