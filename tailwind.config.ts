import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'

/** Zero To design tokens, Direction C. One source of truth for colour, type, spacing and radius:
 *  screens use these keys only, never arbitrary values like text-[13px]. */
const scaleSpacing = { '0.25': '0.0625rem', '0.75': '0.1875rem', '1.25': '0.3125rem', '1.75': '0.4375rem', '2.25': '0.5625rem', '2.75': '0.6875rem', '3.25': '0.8125rem', '3.75': '0.9375rem', '4.25': '1.0625rem', '4.5': '1.125rem', '4.75': '1.1875rem', '5.25': '1.3125rem', '5.5': '1.375rem', '6.5': '1.625rem', '7.5': '1.875rem', '8.5': '2.125rem', '9.5': '2.375rem', '10.5': '2.625rem', '13': '3.25rem', '17.5': '4.375rem', '20.5': '5.125rem', '21.5': '5.375rem', '23': '5.75rem', '26': '6.5rem', '27.5': '6.875rem', '30': '7.5rem', '32.5': '8.125rem', '37.5': '9.375rem', '42': '10.5rem', '45': '11.25rem', '55': '13.75rem', '65': '16.25rem', '70': '17.5rem', '105': '26.25rem', '140': '35rem', '155': '38.75rem', '180': '45rem', '190': '47.5rem' }

const scale = {
  width: { '42pct': '42%', '78pct': '78%' },
  fontSize: { '9.5': '9.5px', '10': '10px', '10.5': '10.5px', '11': '11px', '11.5': '11.5px', '12': '12px', '12.5': '12.5px', '13': '13px', '13.5': '13.5px', '14': '14px', '14.5': '14.5px', '15': '15px', '16': '16px', '17': '17px', '18': '18px', '19': '19px', '20': '20px', '21': '21px', '22': '22px', '23': '23px', '26': '26px', '30': '30px', '32': '32px', '34': '34px', '38': '38px', '40': '40px', '42': '42px', '44': '44px', '46': '46px', '56': '56px', '64': '64px', '68': '68px' },
  lineHeight: { '1.04': '1.04', '1.08': '1.08', '1.1': '1.1', '1.2': '1.2', '1.25': '1.25', '1.35': '1.35', '1.4': '1.4', '1.45': '1.45', '1.5': '1.5', '1.55': '1.55', '1.6': '1.6', '1.7': '1.7', '1.8': '1.8', '1.85': '1.85', '1.9': '1.9', '1.95': '1.95', '2': '2' },
  letterSpacing: { 'neg-2': '-2px', 'neg-1.6': '-1.6px', 'neg-1.2': '-1.2px', 'neg-0.8': '-.8px', 'neg-0.6': '-.6px', 'neg-0.4': '-.4px', 'neg-0.3': '-.3px', 'neg-0.2': '-.2px', '0.3': '.3px' },
  maxWidth: { '42ch': '42ch', '60ch': '60ch', '420': '420px', '520': '520px', '540': '540px', '560': '560px', '620': '620px', '640': '640px', '660': '660px', '720': '720px', '900': '900px', '1040': '1040px', '1120': '1120px', '1180': '1180px' },
  gridTemplateColumns: { '80-120': '.8fr 1.2fr', 'fill-356': '1fr 356px', 'fill-380': '1fr 380px', '102-98': '1.02fr .98fr', '125-75': '1.25fr .75fr', '130-70': '1.3fr .7fr', '135-65': '1.35fr .65fr', '380-fill': '380px 1fr' },
  borderWidth: { '1.5': '1.5px', '5': '5px', '7': '7px' },
  opacity: { '14': '.14', '42': '.42' },
  rotate: { '1.2': '1.2deg', '2.5': '2.5deg' },
}

/** The public pages' type scale. Six named steps, each far enough from the next to read
 *  as a different level, with the line height Arabic needs. Mobile uses the base step,
 *  desktop the -lg step for the two headline levels. */
const typeScale: Record<string, [string, { lineHeight: string; letterSpacing?: string }]> = {
  cap: ['13px', { lineHeight: '1.6' }],
  body: ['16px', { lineHeight: '1.85' }],
  lead: ['18px', { lineHeight: '1.85' }],
  h3: ['20px', { lineHeight: '1.45' }],
  h2: ['30px', { lineHeight: '1.3', letterSpacing: '-0.4px' }],
  'h2-lg': ['44px', { lineHeight: '1.2', letterSpacing: '-0.8px' }],
  h1: ['40px', { lineHeight: '1.15', letterSpacing: '-0.8px' }],
  'h1-lg': ['64px', { lineHeight: '1.08', letterSpacing: '-1.6px' }],
}

/** Vertical rhythm of the public pages: one gap between sections, one inside a section
 *  (heading to content), one between blocks. */
const rhythm = { section: '6rem', 'section-sm': '4rem', block: '3rem', 'block-sm': '2rem' }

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
        // The one action colour of the public pages: solid buttons and focus rings.
        // Darker than teal in light mode and lighter in dark, so the label always reads.
        accent: {
          DEFAULT: 'rgb(var(--c-accent) / <alpha-value>)',
          hover: 'rgb(var(--c-accent-hover) / <alpha-value>)',
          on: 'rgb(var(--c-on-accent) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'sans-serif'],
        display: ['var(--font-display)', 'sans-serif'],
      },
      borderRadius: { card: '14px', '3': '3px', '5': '5px', '6': '6px', '7': '7px', '8': '8px', '9': '9px', '10': '10px', '11': '11px', '12': '12px', '16': '16px', '18': '18px', '26': '26px' },
      boxShadow: { card: 'var(--shadow-card)', focus: '0 0 0 3px rgb(var(--c-teal) / .09)', float: '0 36px 70px -34px rgba(10,38,36,.6)' },
      spacing: { shell: '252px', topbar: '64px', content: '32px', ...scaleSpacing, ...rhythm },
      // Scale steps the screens use beyond Tailwind's defaults. Spacing keys follow
      // Tailwind's own rule (key × 4 = px); type, radius and widths are keyed by px.
      ...scale,
      fontSize: { ...scale.fontSize, ...typeScale },
    },
  },
  plugins: [
    // Lifts a small inline chip to sit on the heading's text line.
    plugin(({ addUtilities }) => addUtilities({ '.align-raise': { 'vertical-align': '3px' } })),
  ],
}
export default config
