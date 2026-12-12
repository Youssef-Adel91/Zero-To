import type { Config } from 'tailwindcss'

/** Zero To design tokens, Direction C. One source of truth for colour, type and radius. */
const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        chip: 'rgb(var(--c-chip) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        linesoft: 'rgb(var(--c-linesoft) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        faint: 'rgb(var(--c-faint) / <alpha-value>)',
        teal: {
          DEFAULT: 'rgb(var(--c-teal) / <alpha-value>)',
          deep: 'rgb(var(--c-teal-deep) / <alpha-value>)',
          wash: 'rgb(var(--c-teal-wash) / <alpha-value>)',
        },
        lime: {
          DEFAULT: 'rgb(var(--c-lime) / <alpha-value>)',
          ink: 'rgb(var(--c-lime-ink) / <alpha-value>)',
        },
        amber: {
          DEFAULT: 'rgb(var(--c-amber) / <alpha-value>)',
          wash: 'rgb(var(--c-amber-wash) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'sans-serif'],
        display: ['var(--font-display)', 'sans-serif'],
      },
      borderRadius: { card: '14px' },
      boxShadow: { card: 'var(--shadow-card)' },
      spacing: { shell: '252px', topbar: '64px', content: '32px' },
    },
  },
  plugins: [],
}
export default config
