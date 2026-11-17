import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { vitePrerenderPlugin } from 'vite-prerender-plugin'
import { properties } from './src/data/listings.js'

const propertyPrerenderRoutes = properties.map(
  (property) => `/lands/${property.slug}`
)

export default defineConfig({
  plugins: [
    react(),
    vitePrerenderPlugin({
      prerenderScript: path.resolve(process.cwd(), 'src/prerender.jsx'),
      renderTarget: '#root',
      additionalPrerenderRoutes: [
        '/lands',
        '/terms',
        '/privacy',
        ...propertyPrerenderRoutes,
      ],
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('react-dom-server') ||
            id.includes('react-dom/server') ||
            id.includes('/server.browser') ||
            id.includes('/server.node') ||
            id.includes('src/prerender.jsx')
          ) {
            return 'prerender-only'
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/client') ||
            id.includes('node_modules/react-dom/cjs/react-dom-client') ||
            id.includes('node_modules/react-dom/index') ||
            id.includes('node_modules/scheduler')
          ) {
            return 'react-vendor'
          }
          if (id.includes('src/App.jsx')) {
            return 'app-main'
          }
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
})

