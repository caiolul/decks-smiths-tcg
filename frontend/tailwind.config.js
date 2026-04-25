/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cinzel Decorative"', 'serif'],
        heading: ['"Cinzel"', 'serif'],
        body: ['"Crimson Pro"', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        forge: {
          bg: '#0a0a0f',
          surface: '#111118',
          card: '#16161f',
          border: '#2a2a3a',
          accent: '#c8a96e',
          gold: '#e8c97e',
          ember: '#e05c2a',
          arcane: '#7c5cbf',
          divine: '#4a9eff',
          nature: '#4a9e6e',
          void: '#2a1a4a',
        }
      },
      backgroundImage: {
        'forge-gradient': 'radial-gradient(ellipse at top, #1a1025 0%, #0a0a0f 60%)',
        'card-shine': 'linear-gradient(135deg, rgba(200,169,110,0.1) 0%, transparent 50%, rgba(200,169,110,0.05) 100%)',
      },
      boxShadow: {
        'card-glow': '0 0 20px rgba(200,169,110,0.15), 0 4px 20px rgba(0,0,0,0.8)',
        'ember-glow': '0 0 30px rgba(224,92,42,0.3)',
        'arcane-glow': '0 0 30px rgba(124,92,191,0.3)',
      }
    },
  },
  plugins: [],
}
