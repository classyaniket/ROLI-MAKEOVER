import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#fdfaf6',
          deep: '#f8f2ea',
        },
        blush: {
          50: '#fdf7f9',
          100: '#fbeef2',
          200: '#f7dde5',
          300: '#f0c4d1',
          400: '#e59fb6',
          500: '#d97a99',
          600: '#c25f80',
        },
        champagne: {
          100: '#f8f1e4',
          200: '#efe1c9',
          300: '#e3cda7',
          400: '#d4b888',
          500: '#c3a26a',
          600: '#a98751',
          700: '#8a6c40',
        },
        maroon: {
          50: '#f8f1f3',
          100: '#efdfe4',
          DEFAULT: '#6b1f36',
          dark: '#541729',
        },
        ink: {
          DEFAULT: '#4a423d',
          soft: '#6f655e',
          faint: '#9a8f87',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'Times New Roman', 'serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(122, 90, 77, 0.08)',
        'glass-lg': '0 18px 48px rgba(122, 90, 77, 0.12)',
        soft: '0 2px 12px rgba(122, 90, 77, 0.06)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(0, -22px, 0) scale(1.04)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translate3d(0, 18px, 0)' },
          to: { opacity: '1', transform: 'translate3d(0, 0, 0)' },
        },
      },
      animation: {
        float: 'float 14s ease-in-out infinite',
        'float-slow': 'float 22s ease-in-out infinite',
        'fade-up': 'fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
};

export default config;
