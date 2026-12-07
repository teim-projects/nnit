import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

const assetCachePlugin = {
  name: 'asset-cache-headers',
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url && req.url.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      }
      next()
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), assetCachePlugin],

  server: {
    host: true,
    port: 5173,
    headers: SECURITY_HEADERS,
    watch: {
      usePolling: true,
    },
  },

  preview: {
    headers: SECURITY_HEADERS,
  },

  build: {
    sourcemap: true,
    minify: 'esbuild',
    cssMinify: true,
    chunkSizeWarningLimit: 800,
  },
})
