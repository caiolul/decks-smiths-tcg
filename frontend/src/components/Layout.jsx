import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { Swords, Library, Home, Plus, Upload } from 'lucide-react'
import { useStore } from '../store/useStore.js'
import { useRef } from 'react'
import toast from 'react-hot-toast'

export default function Layout() {
  const { importDeck } = useStore()
  const navigate = useNavigate()
  const fileRef = useRef()

  const handleImport = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const ok = await importDeck(file)
    if (ok) {
      toast.success('Deck importado!')
      navigate('/builder')
    } else {
      toast.error('Falha ao importar o deck')
    }
    e.target.value = ''
  }

  return (
    <div className="min-h-screen bg-forge-gradient flex flex-col">
      {/* Top Nav */}
      <nav className="border-b border-forge-border bg-forge-surface/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-screen-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <NavLink to="/" className="flex items-center gap-2.5 group">
            <Swords className="w-6 h-6 text-forge-accent group-hover:text-forge-gold transition-colors" />
            <span className="font-display text-lg text-forge-accent tracking-wide glow-text group-hover:text-forge-gold transition-colors">
              DeckSmith TCG
            </span>
          </NavLink>

          <div className="flex items-center gap-1">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-heading transition-colors ${isActive ? 'text-forge-accent bg-forge-accent/10' : 'text-gray-400 hover:text-gray-200'}`
              }
            >
              <Home className="w-4 h-4" /> Início
            </NavLink>
            <NavLink
              to="/builder"
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-heading transition-colors ${isActive ? 'text-forge-accent bg-forge-accent/10' : 'text-gray-400 hover:text-gray-200'}`
              }
            >
              <Swords className="w-4 h-4" /> Builder
            </NavLink>
            <NavLink
              to="/decks"
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-heading transition-colors ${isActive ? 'text-forge-accent bg-forge-accent/10' : 'text-gray-400 hover:text-gray-200'}`
              }
            >
              <Library className="w-4 h-4" /> Meus Decks
            </NavLink>
          </div>

          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
            <button onClick={() => fileRef.current.click()} className="forge-btn-ghost flex items-center gap-2 text-xs">
              <Upload className="w-3.5 h-3.5" /> Importar
            </button>
            <button
              onClick={() => navigate('/builder')}
              className="forge-btn-gold flex items-center gap-2 text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Deck
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-forge-border py-4 text-center text-xs text-gray-600 font-mono">
        DeckSmith TCG · APIs: Scryfall (Magic) · YGOProDeck (Yu-Gi-Oh!)
      </footer>
    </div>
  )
}
