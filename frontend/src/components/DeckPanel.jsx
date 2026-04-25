import { Minus, Plus, Trash2, Download, Save, Wand2 } from 'lucide-react'
import { useStore } from '../store/useStore.js'
import { analyzeDeck, getDeckStats, COLOR_SYMBOLS } from '../utils/deckUtils.js'
import toast from 'react-hot-toast'

function ManaBar({ stats }) {
  if (!stats?.curve) return null
  const max = Math.max(...stats.curve.map(c => c.count), 1)
  return (
    <div className="mt-3">
      <p className="text-xs text-gray-500 mb-2 font-heading">Curva de Mana</p>
      <div className="flex items-end gap-1 h-16">
        {stats.curve.map(({ cmc, count }) => (
          <div key={cmc} className="flex-1 flex flex-col items-center gap-0.5">
            <span className="text-xs text-gray-600 font-mono">{count || ''}</span>
            <div
              className="w-full bg-forge-accent/70 rounded-t-sm transition-all duration-500"
              style={{ height: `${(count / max) * 100}%`, minHeight: count > 0 ? '4px' : '0' }}
            />
            <span className="text-xs text-gray-600 font-mono">{cmc}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function YugiohBar({ stats }) {
  if (!stats?.byType) return null
  const types = Object.entries(stats.byType)
  const colors = { Monster: 'bg-orange-500', Spell: 'bg-green-500', Trap: 'bg-purple-500', Other: 'bg-gray-500' }
  return (
    <div className="mt-3">
      <p className="text-xs text-gray-500 mb-2 font-heading">Distribuição</p>
      {types.map(([t, count]) => (
        <div key={t} className="flex items-center gap-2 mb-1">
          <span className="text-xs text-gray-500 w-14 font-body">{t}</span>
          <div className="flex-1 bg-forge-surface rounded-full h-1.5 overflow-hidden">
            <div className={`h-full ${colors[t] || 'bg-gray-500'} rounded-full transition-all`} style={{ width: `${(count / stats.total) * 100}%` }} />
          </div>
          <span className="text-xs text-gray-500 font-mono w-5 text-right">{count}</span>
        </div>
      ))}
    </div>
  )
}

export default function DeckPanel() {
  const { currentDeck, updateCardQty, removeCardFromDeck, saveDeck, exportDeck } = useStore()

  if (!currentDeck) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6">
        <span className="text-5xl opacity-10 mb-4">⚔</span>
        <p className="text-gray-500 font-heading">Nenhum deck aberto</p>
        <p className="text-sm text-gray-600 mt-1">Crie ou carregue um deck para começar</p>
      </div>
    )
  }

  const total = currentDeck.cards.reduce((s, c) => s + (c.qty || 1), 0)
  const tips = analyzeDeck(currentDeck)
  const stats = getDeckStats(currentDeck)

  const handleSave = async () => {
    const ok = await saveDeck()
    if (ok) toast.success('Deck salvo!')
    else toast.error('Erro ao salvar')
  }

  const groupedCards = currentDeck.game === 'magic'
    ? groupByType(currentDeck.cards)
    : currentDeck.game === 'yugioh'
    ? groupByYugiohType(currentDeck.cards)
    : { 'Cartas': currentDeck.cards }

  return (
    <div className="h-full flex flex-col">
      {/* Deck header */}
      <div className="p-4 border-b border-forge-border">
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-heading text-base text-gray-100 leading-tight flex-1 pr-2">{currentDeck.name}</h3>
          <span className={`text-xs font-mono px-2 py-0.5 rounded-full ${
            currentDeck.game === 'magic' ? 'game-badge-magic' :
            currentDeck.game === 'yugioh' ? 'game-badge-yugioh' : 'game-badge-fab'
          }`}>
            {total} cartas
          </span>
        </div>
        {currentDeck.format && <p className="text-xs text-gray-600">{currentDeck.format}</p>}

        <div className="flex gap-2 mt-3">
          <button onClick={handleSave} className="forge-btn-gold flex items-center gap-1.5 text-xs flex-1 justify-center">
            <Save className="w-3 h-3" /> Salvar
          </button>
          <button onClick={exportDeck} className="forge-btn-ghost flex items-center gap-1.5 text-xs px-3">
            <Download className="w-3 h-3" />
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <>
            {stats.game === 'magic' && <ManaBar stats={stats} />}
            {stats.game === 'yugioh' && <YugiohBar stats={stats} />}
          </>
        )}
      </div>

      {/* Tips */}
      {tips.length > 0 && (
        <div className="p-3 border-b border-forge-border">
          <div className="flex items-center gap-1.5 mb-2">
            <Wand2 className="w-3.5 h-3.5 text-forge-accent" />
            <span className="text-xs font-heading text-forge-accent">Dicas</span>
          </div>
          <div className="space-y-1.5 max-h-28 overflow-y-auto">
            {tips.map((tip, i) => (
              <div key={i} className={`text-xs p-2 rounded-lg leading-relaxed ${
                tip.type === 'warning' ? 'bg-yellow-900/20 text-yellow-300/80 border border-yellow-800/30' :
                tip.type === 'success' ? 'bg-green-900/20 text-green-300/80 border border-green-800/30' :
                'bg-forge-surface text-gray-400 border border-forge-border'
              }`}>
                {tip.icon} {tip.msg}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Card list */}
      <div className="flex-1 overflow-y-auto">
        {currentDeck.cards.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center p-4">
            <p className="text-sm text-gray-600">Nenhuma carta ainda</p>
            <p className="text-xs text-gray-700 mt-1">Busque e adicione cartas ao deck</p>
          </div>
        ) : (
          Object.entries(groupedCards).map(([group, cards]) => (
            <div key={group}>
              <div className="px-3 py-1.5 bg-forge-surface/50 border-y border-forge-border/50 sticky top-0">
                <span className="text-xs font-heading text-gray-500">{group} ({cards.reduce((s, c) => s + (c.qty || 1), 0)})</span>
              </div>
              {cards.map(card => (
                <div key={card.id} className="flex items-center gap-2 px-3 py-2 hover:bg-forge-surface/30 group border-b border-forge-border/20 transition-colors">
                  {card.image_small && (
                    <img src={card.image_small} alt="" className="w-7 h-9 object-cover rounded-sm border border-forge-border/30 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-200 truncate font-body">{card.name}</p>
                    <p className="text-xs text-gray-600 truncate">
                      {card.game === 'magic' ? card.mana_cost || card.type_line?.split('—')[0]?.trim() : card.type}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => updateCardQty(card.id, (card.qty || 1) - 1)} className="w-5 h-5 rounded flex items-center justify-center bg-forge-surface hover:bg-forge-border transition-colors">
                      <Minus className="w-2.5 h-2.5 text-gray-400" />
                    </button>
                    <span className="text-xs font-mono text-forge-accent w-4 text-center">{card.qty || 1}</span>
                    <button onClick={() => updateCardQty(card.id, (card.qty || 1) + 1)} className="w-5 h-5 rounded flex items-center justify-center bg-forge-surface hover:bg-forge-border transition-colors">
                      <Plus className="w-2.5 h-2.5 text-gray-400" />
                    </button>
                    <button onClick={() => removeCardFromDeck(card.id)} className="w-5 h-5 rounded flex items-center justify-center hover:bg-red-900/30 transition-colors ml-1">
                      <Trash2 className="w-2.5 h-2.5 text-red-500/50 hover:text-red-400" />
                    </button>
                  </div>
                  <span className={`text-xs font-mono text-forge-accent ml-1 group-hover:hidden`}>{card.qty || 1}x</span>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function groupByType(cards) {
  const groups = {}
  cards.forEach(card => {
    let group = 'Outros'
    const t = (card.type_line || '').toLowerCase()
    if (t.includes('creature')) group = 'Criaturas'
    else if (t.includes('planeswalker')) group = 'Planeswalkers'
    else if (t.includes('instant')) group = 'Instântâneos'
    else if (t.includes('sorcery')) group = 'Feitiços'
    else if (t.includes('enchantment')) group = 'Encantamentos'
    else if (t.includes('artifact')) group = 'Artefatos'
    else if (t.includes('land')) group = 'Terrenos'
    groups[group] = groups[group] || []
    groups[group].push(card)
  })
  const order = ['Criaturas', 'Planeswalkers', 'Instântâneos', 'Feitiços', 'Encantamentos', 'Artefatos', 'Terrenos', 'Outros']
  const sorted = {}
  order.forEach(k => { if (groups[k]) sorted[k] = groups[k] })
  return sorted
}

function groupByYugiohType(cards) {
  const groups = {}
  cards.forEach(card => {
    let group = 'Outros'
    const t = (card.type || '').toLowerCase()
    if (t.includes('monster')) group = 'Monstros'
    else if (t.includes('spell')) group = 'Magias'
    else if (t.includes('trap')) group = 'Armadilhas'
    groups[group] = groups[group] || []
    groups[group].push(card)
  })
  return groups
}
