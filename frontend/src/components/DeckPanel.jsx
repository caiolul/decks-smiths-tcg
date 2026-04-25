import { useState } from 'react'
import { Minus, Plus, Trash2, Download, Save, Wand2, FileText, History, Copy, Check, X, RotateCcw } from 'lucide-react'
import { useStore } from '../store/useStore.js'
import { analyzeDeck, getDeckStats } from '../utils/deckUtils.js'
import toast from 'react-hot-toast'

// ─── Mana curve bar ───────────────────────────────────────────────────────────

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
  const colors = { Monster: 'bg-orange-500', Spell: 'bg-green-500', Trap: 'bg-purple-500', Other: 'bg-gray-500' }
  return (
    <div className="mt-3">
      <p className="text-xs text-gray-500 mb-2 font-heading">Distribuição</p>
      {Object.entries(stats.byType).map(([t, count]) => (
        <div key={t} className="flex items-center gap-2 mb-1">
          <span className="text-xs text-gray-500 w-14 font-body">{t}</span>
          <div className="flex-1 bg-forge-surface rounded-full h-1.5 overflow-hidden">
            <div className={`h-full ${colors[t] || 'bg-gray-500'} rounded-full`} style={{ width: `${(count / stats.total) * 100}%` }} />
          </div>
          <span className="text-xs text-gray-500 font-mono w-5 text-right">{count}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Markdown export ──────────────────────────────────────────────────────────

function generateDeckMarkdown(deck) {
  const total = deck.cards.reduce((s, c) => s + (c.qty || 1), 0)
  const tips = analyzeDeck(deck)
  const stats = getDeckStats(deck)
  const now = new Date().toLocaleDateString('pt-BR', { dateStyle: 'long' })
  const lines = []

  lines.push(`# Análise de Deck — ${deck.name}`)
  lines.push(`> **Gerado por DeckSmith TCG** · ${now}`)
  lines.push(``)
  lines.push(`## Informações Gerais`)
  lines.push(`| Campo | Valor |`)
  lines.push(`|-------|-------|`)
  lines.push(`| **Jogo** | ${deck.game === 'magic' ? 'Magic: The Gathering' : deck.game === 'yugioh' ? 'Yu-Gi-Oh!' : 'Flesh and Blood'} |`)
  lines.push(`| **Formato** | ${deck.format || 'Não especificado'} |`)
  lines.push(`| **Total** | ${total} cartas |`)
  if (deck.description) lines.push(`| **Descrição** | ${deck.description} |`)
  lines.push(``)

  if (stats?.curve) {
    lines.push(`## Curva de Mana`)
    lines.push(`| CMC | Qtd |`)
    lines.push(`|-----|-----|`)
    stats.curve.forEach(({ cmc, count }) => { if (count > 0) lines.push(`| ${cmc} | ${count} |`) })
    lines.push(``)
  }
  if (stats?.byType) {
    lines.push(`## Distribuição`)
    Object.entries(stats.byType).forEach(([t, c]) => lines.push(`- ${t}: **${c}**`))
    lines.push(``)
  }

  if (tips.length) {
    lines.push(`## Análise Automática`)
    tips.forEach(t => lines.push(`- ${t.type === 'warning' ? '⚠️' : t.type === 'success' ? '✅' : 'ℹ️'} ${t.msg}`))
    lines.push(``)
  }

  const grouped = groupByType(deck.cards, deck.game)
  lines.push(`## Lista de Cartas`)
  Object.entries(grouped).forEach(([group, cards]) => {
    lines.push(`### ${group} (${cards.reduce((s, c) => s + (c.qty || 1), 0)})`)
    cards.forEach(card => {
      const qty = card.qty || 1
      const extra = card.game === 'magic'
        ? ` — ${card.type_line || ''} ${card.mana_cost ? `[${card.mana_cost}]` : ''}`
        : card.game === 'yugioh' ? ` — ${card.type || ''}` : ''
      lines.push(`- **${qty}x ${card.name}**${extra}`)
      const text = card.oracle_text || card.desc || ''
      if (text) lines.push(`  > ${text.replace(/\n/g, ' ').substring(0, 200)}${text.length > 200 ? '…' : ''}`)
    })
    lines.push(``)
  })

  lines.push(`---`)
  lines.push(`## Instruções para IA`)
  lines.push(`Cole este arquivo numa conversa com Claude, ChatGPT, etc. e pergunte:`)
  lines.push(`- *"Este deck está otimizado para ${deck.format || 'o formato escolhido'}?"*`)
  lines.push(`- *"Quais cartas devo substituir e por quê?"*`)
  lines.push(`- *"Sugira cartas que combinem com a estratégia deste deck"*`)

  return lines.join('\n')
}

// ─── Moxfield / TappedOut export ─────────────────────────────────────────────
// Both sites accept the same "QUANTITY CARD NAME" plain-text format.

function generateTextExport(deck) {
  const grouped = groupByType(deck.cards, deck.game)
  const lines = [`// ${deck.name}${deck.format ? ` [${deck.format}]` : ''}`]
  Object.entries(grouped).forEach(([group, cards]) => {
    lines.push(``)
    lines.push(`// ${group}`)
    cards.forEach(card => lines.push(`${card.qty || 1} ${card.name}`))
  })
  return lines.join('\n')
}

// ─── Grouping helpers ─────────────────────────────────────────────────────────

function groupByType(cards, game) {
  if (game === 'yugioh') {
    const g = {}
    cards.forEach(card => {
      const t = (card.type || '').toLowerCase()
      const group = t.includes('monster') ? 'Monstros' : t.includes('spell') ? 'Magias' : t.includes('trap') ? 'Armadilhas' : 'Outros'
      g[group] = g[group] || []
      g[group].push(card)
    })
    return g
  }
  const g = {}
  cards.forEach(card => {
    const t = (card.type_line || '').toLowerCase()
    let group = 'Outros'
    if (t.includes('creature')) group = 'Criaturas'
    else if (t.includes('planeswalker')) group = 'Planeswalkers'
    else if (t.includes('instant')) group = 'Instântâneos'
    else if (t.includes('sorcery')) group = 'Feitiços'
    else if (t.includes('enchantment')) group = 'Encantamentos'
    else if (t.includes('artifact')) group = 'Artefatos'
    else if (t.includes('land')) group = 'Terrenos'
    g[group] = g[group] || []
    g[group].push(card)
  })
  const order = ['Criaturas', 'Planeswalkers', 'Instântâneos', 'Feitiços', 'Encantamentos', 'Artefatos', 'Terrenos', 'Outros']
  const sorted = {}
  order.forEach(k => { if (g[k]) sorted[k] = g[k] })
  return sorted
}

// ─── Version History panel ────────────────────────────────────────────────────

function VersionPanel({ deckId, onClose, onRestored }) {
  const [versions, setVersions] = useState(null)
  const [labelInput, setLabelInput] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const res = await fetch(`/api/decks/${deckId}/versions`)
    setVersions(await res.json())
  }

  useState(() => { load() }, [])

  const saveNamed = async () => {
    if (!labelInput.trim()) return
    setSaving(true)
    await fetch(`/api/decks/${deckId}/versions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: labelInput.trim() }),
    })
    setLabelInput('')
    setSaving(false)
    toast.success('Versão salva!')
    load()
  }

  const restore = async (versionId) => {
    if (!confirm('Restaurar esta versão? O estado atual será salvo automaticamente.')) return
    await fetch(`/api/decks/${deckId}/versions/${versionId}/restore`, { method: 'POST' })
    toast.success('Versão restaurada!')
    onRestored()
    onClose()
  }

  const del = async (versionId) => {
    await fetch(`/api/decks/${deckId}/versions/${versionId}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="absolute inset-0 bg-forge-surface z-20 flex flex-col">
      <div className="flex items-center justify-between p-3 border-b border-forge-border">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-forge-accent" />
          <span className="text-sm font-heading text-gray-200">Histórico de Versões</span>
        </div>
        <button onClick={onClose} className="w-7 h-7 rounded hover:bg-forge-border flex items-center justify-center">
          <X className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      {/* Save named version */}
      <div className="p-3 border-b border-forge-border">
        <p className="text-xs text-gray-500 mb-2">Salvar versão nomeada</p>
        <div className="flex gap-2">
          <input
            value={labelInput}
            onChange={e => setLabelInput(e.target.value)}
            placeholder="Ex: Pré-torneio, v2 com remoções..."
            className="flex-1 bg-forge-card border border-forge-border rounded px-2 py-1.5 text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-forge-accent/50"
            onKeyDown={e => e.key === 'Enter' && saveNamed()}
          />
          <button
            onClick={saveNamed}
            disabled={saving || !labelInput.trim()}
            className="forge-btn-gold text-xs px-3 disabled:opacity-40"
          >
            Salvar
          </button>
        </div>
      </div>

      {/* Version list */}
      <div className="flex-1 overflow-y-auto">
        {versions === null && (
          <div className="flex items-center justify-center h-20">
            <span className="text-xs text-gray-600">Carregando...</span>
          </div>
        )}
        {versions?.length === 0 && (
          <div className="flex items-center justify-center h-20">
            <span className="text-xs text-gray-600">Nenhuma versão ainda</span>
          </div>
        )}
        {versions?.map(v => (
          <div key={v.id} className="flex items-center gap-2 px-3 py-2.5 border-b border-forge-border/30 hover:bg-forge-card/50 group">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-200 font-body truncate">{v.label}</p>
              <p className="text-xs text-gray-600 font-mono">
                {new Date(v.created_at).toLocaleDateString('pt-BR', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                {' · '}{v.cards.length} cartas
                {!v.auto && <span className="text-forge-accent ml-1">★</span>}
              </p>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => restore(v.id)}
                title="Restaurar"
                className="w-6 h-6 rounded hover:bg-forge-accent/20 flex items-center justify-center"
              >
                <RotateCcw className="w-3 h-3 text-forge-accent" />
              </button>
              <button
                onClick={() => del(v.id)}
                title="Excluir"
                className="w-6 h-6 rounded hover:bg-red-900/30 flex items-center justify-center"
              >
                <Trash2 className="w-3 h-3 text-red-500/50" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Export modal (Moxfield / TappedOut) ─────────────────────────────────────

function ExportTextModal({ deck, onClose }) {
  const text = generateTextExport(deck)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Copiado!')
  }

  const download = () => {
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${deck.name.replace(/\s+/g, '_')}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="absolute inset-0 bg-forge-surface z-20 flex flex-col">
      <div className="flex items-center justify-between p-3 border-b border-forge-border">
        <span className="text-sm font-heading text-gray-200">Export Moxfield / TappedOut</span>
        <button onClick={onClose} className="w-7 h-7 rounded hover:bg-forge-border flex items-center justify-center">
          <X className="w-4 h-4 text-gray-500" />
        </button>
      </div>
      <div className="p-3 flex gap-2 border-b border-forge-border">
        <button onClick={copy} className="forge-btn-gold flex items-center gap-1.5 text-xs flex-1 justify-center">
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copiado!' : 'Copiar'}
        </button>
        <button onClick={download} className="forge-btn-ghost flex items-center gap-1.5 text-xs flex-1 justify-center">
          <Download className="w-3 h-3" /> Baixar .txt
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <pre className="text-xs text-gray-400 font-mono leading-relaxed whitespace-pre-wrap">{text}</pre>
      </div>
      <p className="text-xs text-gray-700 text-center p-2 border-t border-forge-border">
        Cole em Moxfield → Import Deck · TappedOut → Import
      </p>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function DeckPanel() {
  const { currentDeck, updateCardQty, removeCardFromDeck, saveDeck, exportDeck, setCurrentDeck } = useStore()
  const [showVersions, setShowVersions] = useState(false)
  const [showExportText, setShowExportText] = useState(false)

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

  const handleExportMD = () => {
    const md = generateDeckMarkdown(currentDeck)
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${currentDeck.name.replace(/\s+/g, '_')}_analise.md`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Markdown exportado!')
  }

  const handleRestored = async () => {
    // Reload deck from backend after restore
    if (!currentDeck.id) return
    const res = await fetch(`/api/decks/${currentDeck.id}`)
    const updated = await res.json()
    setCurrentDeck(updated)
  }

  const grouped = groupByType(currentDeck.cards, currentDeck.game)

  return (
    <div className="h-full flex flex-col relative">
      {/* Overlay panels */}
      {showVersions && currentDeck.id && (
        <VersionPanel
          deckId={currentDeck.id}
          onClose={() => setShowVersions(false)}
          onRestored={handleRestored}
        />
      )}
      {showExportText && (
        <ExportTextModal deck={currentDeck} onClose={() => setShowExportText(false)} />
      )}

      {/* Deck header */}
      <div className="p-4 border-b border-forge-border shrink-0">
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

        {/* Row 1: Save + JSON */}
        <div className="flex gap-2 mt-3">
          <button onClick={handleSave} className="forge-btn-gold flex items-center gap-1.5 text-xs flex-1 justify-center">
            <Save className="w-3 h-3" /> Salvar
          </button>
          <button onClick={exportDeck} title="Exportar JSON" className="forge-btn-ghost text-xs px-3">
            <Download className="w-3 h-3" />
          </button>
          <button onClick={handleExportMD} title="Exportar Markdown para IA" className="forge-btn-ghost text-xs px-3">
            <FileText className="w-3 h-3" />
          </button>
          <button
            onClick={() => setShowExportText(true)}
            title="Exportar para Moxfield / TappedOut"
            className="forge-btn-ghost text-xs px-3"
          >
            <Copy className="w-3 h-3" />
          </button>
          {currentDeck.id && (
            <button
              onClick={() => setShowVersions(true)}
              title="Histórico de versões"
              className="forge-btn-ghost text-xs px-3"
            >
              <History className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Icon legend */}
        <div className="flex gap-3 mt-1.5 justify-center">
          {[
            { icon: Download, label: 'JSON' },
            { icon: FileText, label: 'MD·IA' },
            { icon: Copy, label: 'Moxfield' },
            { icon: History, label: 'Histórico' },
          ].map(({ icon: Icon, label }) => (
            <span key={label} className="flex items-center gap-0.5 text-xs text-gray-700">
              <Icon className="w-2.5 h-2.5" /> {label}
            </span>
          ))}
        </div>

        {stats && (
          <>
            {stats.game === 'magic' && <ManaBar stats={stats} />}
            {stats.game === 'yugioh' && <YugiohBar stats={stats} />}
          </>
        )}
      </div>

      {/* Tips */}
      {tips.length > 0 && (
        <div className="p-3 border-b border-forge-border shrink-0">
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
          Object.entries(grouped).map(([group, cards]) => (
            <div key={group}>
              <div className="px-3 py-1.5 bg-forge-surface/50 border-y border-forge-border/50 sticky top-0">
                <span className="text-xs font-heading text-gray-500">
                  {group} ({cards.reduce((s, c) => s + (c.qty || 1), 0)})
                </span>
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
                  <span className="text-xs font-mono text-forge-accent ml-1 group-hover:hidden">{card.qty || 1}x</span>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
