import type { Config } from 'tailwindcss';

/**
 * Colours are semantic aliases that resolve through CSS variables set by the
 * nearest `[data-plate]` ancestor (graphite / aluminum / signal), so a
 * component never needs to know which plate it is sitting on.
 * See src/app/globals.css.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        raised: 'var(--raised)',
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        t1: 'var(--text-1)',
        t2: 'var(--text-2)',
        t3: 'var(--text-3)',
        /** Active / emphasis colour that is always legible as text on the current plate. */
        mark: 'var(--mark)',
        /** The one accent. On aluminum use it as a fill only, never as text. */
        signal: 'var(--signal)',
        ink: 'var(--signal-ink)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.16, 1, 0.3, 1)',
        inout: 'cubic-bezier(0.76, 0, 0.24, 1)',
      },
      spacing: {
        bar: 'var(--bar-h)',
      },
    },
  },
  plugins: [],
};

export default config;
