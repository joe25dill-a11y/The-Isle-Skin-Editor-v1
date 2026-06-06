/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          base:    'var(--surface-base)',
          card:    'var(--surface-card)',
          inset:   'var(--surface-inset)',
          overlay: 'var(--surface-overlay)',
          header:  'var(--surface-header)',
          thead:   'var(--surface-thead)',
        },
        text: {
          primary:   'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted:     'var(--text-muted)',
          faint:     'var(--text-faint)',
        },
        border: {
          subtle: 'var(--border-subtle)',
          base:   'var(--border-base)',
        },
        ui: {
          hover:        'var(--ui-hover)',
          selected:     'var(--ui-selected)',
          'ghost-border': 'var(--ui-ghost-border)',
          'strong-border': 'var(--ui-strong-border)',
        },
        'text-on-surface': 'var(--text-on-surface)',
        'text-soft':       'var(--text-soft)',
        'code-bg':         'var(--code-bg)',
      },
    },
  },
  plugins: [],
};
