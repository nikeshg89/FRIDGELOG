/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        forest: {
          50: '#F1F7F4',
          100: '#DCECE3',
          200: '#B8D9C7',
          300: '#8ABFA3',
          400: '#569C79',
          500: '#2E7D57',
          600: '#1B5E3F',
          700: '#14452F',
          800: '#0F3524',
          900: '#0A2419',
          950: '#06150E',
        },
        canvas: '#F6F7F6',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 24, 20, 0.04), 0 4px 16px -4px rgba(16, 24, 20, 0.05)',
        'card-hover': '0 4px 12px rgba(16, 24, 20, 0.06), 0 12px 28px -8px rgba(16, 24, 20, 0.08)',
        modal: '0 20px 60px -15px rgba(10, 36, 25, 0.25)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
