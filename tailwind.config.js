/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // "pink.css" accent from the original template — a warm rose/red
        brand: {
          50: '#fdf2f4',
          100: '#fbe1e6',
          400: '#f87171',
          500: '#DC2626',
          600: '#b91c1c',
          700: '#991b1b',
        },
        ink: '#1b1b1f',
      },
      fontFamily: {
        display: ['Montserrat', 'sans-serif'],
        body: ['Lato', 'sans-serif'],
      },
      maxWidth: {
        '8xl': '1400px',
      },
    },
  },
  plugins: [],
}
