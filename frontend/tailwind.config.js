/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        noir: {
          50: 'rgb(var(--color-noir-50-rgb) / <alpha-value>)',
          100: 'rgb(var(--color-noir-100-rgb) / <alpha-value>)',
          200: 'rgb(var(--color-noir-200-rgb) / <alpha-value>)',
          300: 'rgb(var(--color-noir-300-rgb) / <alpha-value>)',
          400: 'rgb(var(--color-noir-400-rgb) / <alpha-value>)',
          500: 'rgb(var(--color-noir-500-rgb) / <alpha-value>)',
          600: 'rgb(var(--color-noir-600-rgb) / <alpha-value>)',
          700: 'rgb(var(--color-noir-700-rgb) / <alpha-value>)',
          800: 'rgb(var(--color-noir-800-rgb) / <alpha-value>)',
          850: 'rgb(var(--color-noir-850-rgb) / <alpha-value>)',
          900: 'rgb(var(--color-noir-900-rgb) / <alpha-value>)',
          950: 'rgb(var(--color-noir-950-rgb) / <alpha-value>)',
        },
        gold: {
          300: 'rgb(var(--color-gold-300-rgb) / <alpha-value>)',
          400: 'rgb(var(--color-gold-400-rgb) / <alpha-value>)',
          500: 'rgb(var(--color-gold-500-rgb) / <alpha-value>)',
          600: 'rgb(var(--color-gold-600-rgb) / <alpha-value>)',
        },
        amazon: {
          orange: '#ff9900',
          amber: '#fb641b',
          yellow: '#ffd814',
          navy: '#131921',
          lightNavy: '#232f3e',
          blue: '#2874f0',
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.5s ease-out forwards',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        shimmer: 'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(20px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
    },
  },
  plugins: [],
};
