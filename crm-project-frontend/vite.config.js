import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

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
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('three') || id.includes('@react-three')) return 'vendor-three';
          if (id.includes('@react-pdf') || id.includes('pdfkit') || id.includes('fontkit')) return 'vendor-pdf';
          if (id.includes('recharts') || id.includes('apexcharts') || id.includes('chart.js')) return 'vendor-charts';
          if (id.includes('country-state-city')) return 'vendor-geo';
          if (id.includes('@fortawesome') || id.includes('react-icons') || id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) return 'vendor-react';
        },
      },
    },
  },
})
