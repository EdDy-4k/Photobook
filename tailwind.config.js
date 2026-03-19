/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0e0e0e',
        'ink-soft': '#1c1c1c',
        'ink-muted': '#2a2a2a',
        rule: '#333333',
        dust: '#8a8a8a',
        paper: '#f5f2ec',
        accent: '#c8a96e',
        'accent-dim': '#9a7d4a',
      },
      fontFamily: {
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        mono: ['"DM Mono"', '"Courier New"', 'monospace'],
      },
    },
  },
  plugins: [],
};
