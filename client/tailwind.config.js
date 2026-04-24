/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        navy: {
          950: '#060b1a',
          900: '#0b1222',
          800: '#111a31',
          700: '#1a2644',
          600: '#24335a',
        },
        grade: {
          A: '#15803d',
          'A-dark': '#14532d',
          B: '#d97706',
          'B-dark': '#b45309',
          C: '#b91c1c',
          'C-dark': '#7f1d1d',
          unknown: '#475569',
        },
      },
      boxShadow: {
        panel: '0 1px 2px rgba(15,23,42,0.08), 0 2px 6px rgba(15,23,42,0.06)',
      },
    },
  },
  plugins: [],
};
