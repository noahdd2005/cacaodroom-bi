/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cacao: {
          50: '#f7f3f0',
          100: '#e9ddd3',
          200: '#d4b8a3',
          300: '#bd9173',
          400: '#a87150',
          500: '#8a553a',
          600: '#6f432e',
          700: '#573425',
          800: '#3d2419',
          900: '#2a1810',
        },
      },
    },
  },
  plugins: [],
};
