import { create } from 'zustand'

const API = '/api'

export const useStore = create((set, get) => ({
  // UI state
  activeGame: 'magic',
  currentDeck: null,
  searchResults: [],
  isSearching: false,
  searchQuery: '',
  sidebarOpen: true,

  setActiveGame: (game) => set({ activeGame: game, searchResults: [], searchQuery: '' }),
  setSidebarOpen: (v) => set({ sidebarOpen: v }),

  // Deck management
  setCurrentDeck: (deck) => set({ currentDeck: deck }),

  createNewDeck: (name, game, format = '', description = '') => {
    const deck = {
      id: null,
      name,
      game,
      format,
      description,
      cards: [],
      isNew: true,
    }
    set({ currentDeck: deck, activeGame: game })
  },

  addCardToDeck: (card, qty = 1) => {
    const { currentDeck } = get()
    if (!currentDeck) return
    const existing = currentDeck.cards.find(c => c.id === card.id)
    let cards
    if (existing) {
      cards = currentDeck.cards.map(c =>
        c.id === card.id ? { ...c, qty: (c.qty || 1) + qty } : c
      )
    } else {
      cards = [...currentDeck.cards, { ...card, qty }]
    }
    set({ currentDeck: { ...currentDeck, cards } })
  },

  removeCardFromDeck: (cardId) => {
    const { currentDeck } = get()
    if (!currentDeck) return
    const cards = currentDeck.cards.filter(c => c.id !== cardId)
    set({ currentDeck: { ...currentDeck, cards } })
  },

  updateCardQty: (cardId, qty) => {
    const { currentDeck } = get()
    if (!currentDeck) return
    if (qty <= 0) {
      get().removeCardFromDeck(cardId)
      return
    }
    const cards = currentDeck.cards.map(c => c.id === cardId ? { ...c, qty } : c)
    set({ currentDeck: { ...currentDeck, cards } })
  },

  // Search
  setSearchQuery: (q) => set({ searchQuery: q }),

  searchCards: async (query) => {
    const { activeGame } = get()
    if (!query.trim()) { set({ searchResults: [] }); return }
    set({ isSearching: true })
    try {
      const res = await fetch(`${API}/${activeGame}/search?q=${encodeURIComponent(query)}`)
      const data = await res.json()
      set({ searchResults: data.cards || [] })
    } catch (e) {
      console.error(e)
      set({ searchResults: [] })
    } finally {
      set({ isSearching: false })
    }
  },

  // API deck operations
  saveDeck: async () => {
    const { currentDeck } = get()
    if (!currentDeck) return null
    try {
      const payload = {
        name: currentDeck.name,
        game: currentDeck.game,
        format: currentDeck.format,
        description: currentDeck.description,
        cards: currentDeck.cards,
      }
      let res, data
      if (currentDeck.id) {
        res = await fetch(`${API}/decks/${currentDeck.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        res = await fetch(`${API}/decks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        data = await res.json()
        set({ currentDeck: { ...currentDeck, id: data.id, isNew: false } })
      }
      return true
    } catch (e) {
      console.error(e)
      return false
    }
  },

  exportDeck: () => {
    const { currentDeck } = get()
    if (!currentDeck) return
    const blob = new Blob([JSON.stringify(currentDeck, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${currentDeck.name || 'deck'}.json`
    a.click()
    URL.revokeObjectURL(url)
  },

  importDeck: async (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const data = JSON.parse(e.target.result)
          set({ currentDeck: { ...data, isNew: !data.id }, activeGame: data.game })
          resolve(true)
        } catch { resolve(false) }
      }
      reader.readAsText(file)
    })
  },
}))
