/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Ebonyi laterite terracotta deduced from the surveyed estate earth & nav indicator
        brand: {
          50: '#FBF2EF',
          100: '#F5E0DA',
          200: '#EBC2B7',
          400: '#E06D56',
          500: '#B8432E',
          600: '#9A3422',
          700: '#7C2819',
        },
        // Horizon gold from the sunset sky and golden sun-arc emblem
        gold: {
          50: '#FBF6E8',
          100: '#F5E8C3',
          400: '#E9B949',
          500: '#B57B14',
          600: '#92600C',
        },
        // Warm limestone and travertine surfaces deduced from estate roads & villas
        sand: {
          50: '#FAF9F5',
          100: '#F3F0E6',
          200: '#E6E1D3',
          300: '#D4CDBD',
        },
        // Lush tropical palm canopy green for verified titles and WhatsApp actions
        forest: {
          50: '#EFF6F1',
          200: '#C5DFCE',
          700: '#1E5631',
          800: '#164225',
        },
        // Deep palm-shadow charcoal
        ink: {
          DEFAULT: '#1B1E18',
          700: '#2E3329',
          600: '#484D42',
          500: '#5D6256',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        '8xl': '1400px',
      },
    },
  },
  plugins: [],
}
