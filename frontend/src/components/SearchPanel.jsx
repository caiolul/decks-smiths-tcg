import { useState, useCallback } from 'react'
import { Search, Loader2 } from 'lucide-react'
import { useStore } from '../store/useStore.js'
import CardItem from './CardItem.jsx'

export default function SearchPanel() {
  const { searchResults, isSearching, searchCards, searchQuery, setSearchQuery, activeGame } = useStore()
  const [timer, setTimer] = useState(null)

  const handleChange = (e) => {
    const val = e.target.value
    setSearchQuery(val)
    clearTimeout(timer)
    if (val.length >= 2) {
      setTimer(setTimeout(() => searchCards(val), 500))
    }
  }

  const placeholder = {
    magic: 'Ex: Lightning Bolt, Counterspell...',
    yugioh: 'Ex: Blue-Eyes, Dark Magician...',
    fab: 'Ex: Arakni, Dorinthea...',
  }[activeGame] || 'Buscar cartas...'

  return (
    <div className="flex flex-col h-full">
      {/* Search bar */}
      <div className="p-4 border-b border-forge-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleChange}
            placeholder={placeholder}
            className="w-full bg-forge-surface border border-forge-border rounded-lg pl-9 pr-4 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-forge-accent/50 transition-colors font-body"
          />
          {isSearching && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forge-accent animate-spin" />
          )}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-3">
        {!searchQuery && (
          <div className="flex flex-col items-center justify-center h-40 text-center">
            <span className="text-3xl mb-2 opacity-20">
              {activeGame === 'magic' ? '✦' : activeGame === 'yugioh' ? '★' : '⚔'}
            </span>
            <p className="text-sm text-gray-600">Digite para buscar cartas</p>
          </div>
        )}

        {isSearching && !searchResults.length && (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-lg overflow-hidden border border-forge-border">
                <div className="aspect-[2.5/3.5] shimmer bg-forge-surface" />
                <div className="p-2">
                  <div className="h-3 shimmer rounded bg-forge-surface mb-1" />
                  <div className="h-2.5 shimmer rounded bg-forge-surface w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isSearching && searchQuery && !searchResults.length && (
          <div className="flex flex-col items-center justify-center h-40 text-center">
            <p className="text-sm text-gray-500">Nenhuma carta encontrada</p>
            <p className="text-xs text-gray-600 mt-1">Tente outro termo</p>
          </div>
        )}

        {searchResults.length > 0 && (
          <div className="card-grid">
            {searchResults.map(card => (
              <CardItem key={card.id} card={card} showAdd={true} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
