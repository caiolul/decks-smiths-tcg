export function analyzeDeck(deck) {
  if (!deck || !deck.cards.length) return []
  const tips = []
  const total = deck.cards.reduce((sum, c) => sum + (c.qty || 1), 0)
  const game = deck.game

  if (game === 'magic') {
    // Curve analysis
    const lands = deck.cards.filter(c => c.type_line?.toLowerCase().includes('land'))
    const landCount = lands.reduce((s, c) => s + (c.qty || 1), 0)
    const nonLand = total - landCount

    if (total < 60) tips.push({ type: 'warning', icon: '⚠️', msg: `Deck tem ${total} cards. Um deck Standard/Modern precisa de pelo menos 60.` })
    if (total > 60) tips.push({ type: 'info', icon: '💡', msg: `Decks menores são mais consistentes. ${total} cards pode reduzir suas chances de puxar o que precisa.` })
    if (landCount < 20 && nonLand > 0) tips.push({ type: 'warning', icon: '🏔️', msg: `Apenas ${landCount} terrenos. Geralmente 22-24 é o ideal para decks de 60 cards.` })
    if (landCount > 28) tips.push({ type: 'info', icon: '🏔️', msg: `${landCount} terrenos é bastante. Considere reduzir para ter mais feitiços.` })

    const highCmc = deck.cards.filter(c => !c.type_line?.toLowerCase().includes('land') && c.cmc >= 5)
    if (highCmc.length > 6) tips.push({ type: 'info', icon: '💨', msg: `Muitas cartas com custo alto (CMC ≥ 5). Decks mais rápidos costumam vencer torneios.` })

    // Colors
    const colors = new Set(deck.cards.flatMap(c => c.colors || []))
    if (colors.size >= 4) tips.push({ type: 'warning', icon: '🎨', msg: `${colors.size} cores no deck. Muitas cores podem causar problemas de mana. Considere fixadores de mana.` })

    // Interaction
    const removal = deck.cards.filter(c =>
      ['destroy', 'exile', 'counter', '-1/-1', 'damage'].some(k =>
        (c.oracle_text || '').toLowerCase().includes(k)
      )
    )
    if (removal.length < 4) tips.push({ type: 'warning', icon: '🎯', msg: `Poucas remoções detectadas. Remover ameaças do oponente é essencial.` })

    if (total >= 60 && landCount >= 20 && landCount <= 26 && colors.size <= 3) {
      tips.push({ type: 'success', icon: '✨', msg: 'Estrutura básica do deck parece sólida! Base de mana e curva equilibradas.' })
    }

  } else if (game === 'yugioh') {
    if (total < 40) tips.push({ type: 'warning', icon: '⚠️', msg: `Deck tem ${total} cards. O mínimo é 40 cards para um Main Deck válido.` })
    if (total > 60) tips.push({ type: 'warning', icon: '⚠️', msg: `Deck tem ${total} cards. Mais de 60 reduz muito a consistência. Recomendado: 40-45.` })

    const monsters = deck.cards.filter(c => c.type?.toLowerCase().includes('monster'))
    const spells = deck.cards.filter(c => c.type?.toLowerCase().includes('spell'))
    const traps = deck.cards.filter(c => c.type?.toLowerCase().includes('trap'))

    const monsterCount = monsters.reduce((s, c) => s + (c.qty || 1), 0)
    const spellCount = spells.reduce((s, c) => s + (c.qty || 1), 0)
    const trapCount = traps.reduce((s, c) => s + (c.qty || 1), 0)

    if (monsterCount < 15) tips.push({ type: 'info', icon: '👾', msg: `Apenas ${monsterCount} monstros. Geralmente 18-24 monstros dá boa consistência.` })
    if (trapCount > 10) tips.push({ type: 'info', icon: '🪤', msg: `Muitas armadilhas (${trapCount}). Decks modernos de YGO costumam rodar com poucas armadilhas.` })

    // Triplicatas
    const tripled = deck.cards.filter(c => (c.qty || 1) === 3)
    if (tripled.length > 8) tips.push({ type: 'info', icon: '🔁', msg: `Muitas cartas em tripla. Verifique se todas são essenciais para o combo principal.` })

    if (total >= 40 && total <= 45 && monsterCount >= 15) {
      tips.push({ type: 'success', icon: '✨', msg: 'Estrutura enxuta! Decks de 40-45 cards são os mais consistentes em YuGiOh.' })
    }
  }

  return tips
}

export function getDeckStats(deck) {
  if (!deck || !deck.cards.length) return null

  const total = deck.cards.reduce((s, c) => s + (c.qty || 1), 0)

  if (deck.game === 'magic') {
    const byCmc = {}
    deck.cards.forEach(c => {
      if (!c.type_line?.toLowerCase().includes('land')) {
        const cmc = Math.min(c.cmc || 0, 7)
        byCmc[cmc] = (byCmc[cmc] || 0) + (c.qty || 1)
      }
    })
    const curve = Array.from({ length: 8 }, (_, i) => ({ cmc: i === 7 ? '7+' : String(i), count: byCmc[i] || 0 }))
    const byColor = {}
    deck.cards.forEach(c => {
      (c.colors || ['C']).forEach(col => {
        byColor[col] = (byColor[col] || 0) + (c.qty || 1)
      })
    })
    return { total, curve, byColor, game: 'magic' }
  }

  if (deck.game === 'yugioh') {
    const byType = {}
    deck.cards.forEach(c => {
      const t = c.type?.includes('Monster') ? 'Monster' : c.type?.includes('Spell') ? 'Spell' : c.type?.includes('Trap') ? 'Trap' : 'Other'
      byType[t] = (byType[t] || 0) + (c.qty || 1)
    })
    return { total, byType, game: 'yugioh' }
  }

  return { total, game: deck.game }
}

export const MAGIC_FORMATS = ['Standard', 'Modern', 'Legacy', 'Vintage', 'Commander', 'Pioneer', 'Pauper', 'Draft']
export const YUGIOH_FORMATS = ['Advanced', 'Traditional', 'Speed Duel', 'Draft']
export const FAB_FORMATS = ['Classic Constructed', 'Blitz', 'Draft', 'Sealed']

export const COLOR_SYMBOLS = {
  W: { label: 'White', bg: 'bg-yellow-50 text-yellow-900', emoji: '☀️' },
  U: { label: 'Blue', bg: 'bg-blue-600 text-white', emoji: '💧' },
  B: { label: 'Black', bg: 'bg-gray-800 text-gray-100', emoji: '💀' },
  R: { label: 'Red', bg: 'bg-red-600 text-white', emoji: '🔥' },
  G: { label: 'Green', bg: 'bg-green-600 text-white', emoji: '🌿' },
  C: { label: 'Colorless', bg: 'bg-gray-600 text-gray-100', emoji: '◇' },
}
