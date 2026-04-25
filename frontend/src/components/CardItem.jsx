import { useState } from 'react'
import { Plus, Eye } from 'lucide-react'
import { useStore } from '../store/useStore.js'

export default function CardItem({ card, showAdd = true }) {
  const { addCardToDeck, currentDeck } = useStore()
  const [hover, setHover] = useState(false)
  const [imgError, setImgError] = useState(false)

  const handleAdd = (e) => {
    e.stopPropagation()
    addCardToDeck(card)
  }

  const imgSrc = card.image_small || card.image

  return (
    <div
      className="relative group cursor-pointer rounded-lg overflow-hidden border border-forge-border hover:border-forge-accent/40 transition-all duration-300 card-hover bg-forge-card"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {/* Card image */}
      <div className="relative aspect-[2.5/3.5] bg-forge-surface overflow-hidden">
        {imgSrc && !imgError ? (
          <img
            src={imgSrc}
            alt={card.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center">
            <span className="text-2xl mb-2 opacity-30">
              {card.game === 'magic' ? '✦' : card.game === 'yugioh' ? '★' : '⚔'}
            </span>
            <p className="text-xs text-gray-500 font-heading leading-tight">{card.name}</p>
          </div>
        )}

        {/* Hover overlay */}
        {showAdd && currentDeck && (
          <div className={`absolute inset-0 bg-forge-bg/80 flex items-center justify-center transition-opacity duration-200 ${hover ? 'opacity-100' : 'opacity-0'}`}>
            <button
              onClick={handleAdd}
              className="flex items-center gap-1.5 px-3 py-2 bg-forge-accent text-forge-bg rounded-lg text-xs font-heading font-semibold hover:bg-forge-gold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar
            </button>
          </div>
        )}
      </div>

      {/* Card info */}
      <div className="p-2">
        <p className="text-xs font-heading text-gray-200 truncate leading-tight" title={card.name}>
          {card.name}
        </p>
        <div className="flex items-center justify-between mt-1">
          {card.game === 'magic' && (
            <span className="text-xs text-gray-600 font-mono">{card.mana_cost || card.type_line?.split('—')[0]?.trim()}</span>
          )}
          {card.game === 'yugioh' && (
            <span className="text-xs text-gray-600 truncate">{card.race}</span>
          )}
          {card.rarity && (
            <span className={`text-xs font-mono ${
              ['mythic', 'secret rare', 'ultra rare'].some(r => card.rarity?.toLowerCase().includes(r))
                ? 'text-orange-400'
                : card.rarity?.toLowerCase().includes('rare')
                ? 'text-yellow-500'
                : 'text-gray-600'
            }`}>
              {card.rarity?.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
