import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0f0e1a',
        surface: '#1a1928',
        border: '#2a2840',
        accent: {
          DEFAULT: '#10b981',
          hover: '#059669',
          muted: '#10b98120',
        },
        danger: '#ef4444',
        warning: '#f59e0b',
      },
    },
  },
  plugins: [],
}

export default config
