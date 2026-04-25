import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import HomePage from './pages/HomePage.jsx'
import BuilderPage from './pages/BuilderPage.jsx'
import DecksPage from './pages/DecksPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="builder" element={<BuilderPage />} />
        <Route path="decks" element={<DecksPage />} />
      </Route>
    </Routes>
  )
}
