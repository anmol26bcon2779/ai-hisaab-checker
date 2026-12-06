/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        ivory: {
          50: '#FCFBF8',
          100: '#F7F5F0',
          200: '#EFECE4',
        },
        navy: {
          50: '#F0F4F8',
          100: '#DCE5F0',
          600: '#1E3A5F',
          700: '#162C49',
          800: '#102036',
        },
      },
    },
  },
  plugins: [],
};
