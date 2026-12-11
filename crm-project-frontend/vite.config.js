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
  },

  preview: {
    headers: SECURITY_HEADERS,
  },

  build: {
    sourcemap: true,
    minify: 'esbuild',
    cssMinify: true,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('commonjsHelpers')) {
            return 'react-vendor'
          }
          if (!id.includes('node_modules')) return

          if (
            id.includes('/react/') ||
            id.includes('\\react\\') ||
            id.includes('/react-dom/') ||
            id.includes('\\react-dom\\') ||
            id.includes('/react-router') ||
            id.includes('\\react-router') ||
            id.includes('/react-is/') ||
            id.includes('\\react-is\\') ||
            id.includes('/scheduler/') ||
            id.includes('\\scheduler\\')
          ) {
            return 'react-vendor'
          }
          if (
            id.includes('@react-pdf') ||
            id.includes('pdfkit') ||
            id.includes('fontkit')
          ) {
            return 'pdf-vendor'
          }
          if (id.includes('/xlsx/') || id.includes('\\xlsx\\')) {
            return 'excel-vendor'
          }
          if (
            id.includes('apexcharts') ||
            id.includes('chart.js') ||
            id.includes('react-chartjs-2') ||
            id.includes('recharts') ||
            id.includes('victory-vendor')
          ) {
            return 'charts-vendor'
          }
          if (
            id.includes('country-state-city') ||
            id.includes('react-country-state-city')
          ) {
            return 'geo-vendor'
          }
          if (
            id.includes('lucide-react') ||
            id.includes('react-icons') ||
            id.includes('@fortawesome')
          ) {
            return 'icons-vendor'
          }
          if (
            id.includes('framer-motion') ||
            id.includes('sweetalert2') ||
            id.includes('react-select')
          ) {
            return 'ui-vendor'
          }
          if (
            id.includes('/three/') ||
            id.includes('\\three\\') ||
            id.includes('@react-three')
          ) {
            return 'three-vendor'
          }
        },
      },
    },
  },
})
