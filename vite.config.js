import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { vitePrerenderPlugin } from 'vite-prerender-plugin'
import { properties } from './src/data/listings.js'

const propertyPrerenderRoutes = properties.map(
  (property) => `/lands/${property.slug}/`
)

export default defineConfig({
  plugins: [
    react(),
    vitePrerenderPlugin({
      renderTarget: '#root',
      additionalPrerenderRoutes: [
        '/lands/',
        '/terms/',
        '/privacy/',
        ...propertyPrerenderRoutes,
      ],
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
})

