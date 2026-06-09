/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        fredoka: ['Fredoka', 'sans-serif'],
        nunito: ['Nunito', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#946B29',
          dark: '#74531f',
          soft: '#c79a4e',
          tint: '#f3e9d6',
        },
        cream: '#faf6ee',
        ink: {
          DEFAULT: '#2f2a22',
          soft: '#756a58',
        },
        line: '#e8ddc8',
        ok: {
          bg: '#d6f0d6',
          line: '#4CAF50',
        },
        wrong: {
          bg: '#f7d9d2',
          line: '#d9663f',
        },
      },
    },
  },
  plugins: [],
};

// Keyframes added via index.css for animate-slide-up
