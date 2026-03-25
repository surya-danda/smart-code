/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // VS Code dark theme palette
        'vsc-bg':       '#1e1e1e',
        'vsc-sidebar':  '#252526',
        'vsc-panel':    '#2d2d30',
        'vsc-border':   '#3e3e42',
        'vsc-text':     '#d4d4d4',
        'vsc-muted':    '#858585',
        'vsc-accent':   '#0078d4',
        'vsc-accent2':  '#4ec9b0',
        'vsc-green':    '#4caf50',
        'vsc-yellow':   '#ffca28',
        'vsc-red':      '#f44747',
        'vsc-orange':   '#ff8c00',
        'vsc-purple':   '#c586c0',
        'vsc-blue-light': '#9cdcfe',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in':    'fadeIn 0.4s ease-out',
        'slide-up':   'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'glow':       'glow 2s ease-in-out infinite alternate',
        'spin-slow':  'spin 3s linear infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        glow:    { from: { boxShadow: '0 0 5px #0078d4' }, to: { boxShadow: '0 0 20px #0078d4, 0 0 40px #0078d440' } },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-gradient': 'linear-gradient(135deg, #1e1e1e 0%, #252526 50%, #1a1a2e 100%)',
      },
    },
  },
  plugins: [],
}
