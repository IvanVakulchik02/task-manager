import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/*.sqlite*',
        ...(process.env.VITEST ? [] : ['**/server/**']),
      ],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/react-dom/')) return 'react-dom'
          if (id.includes('/node_modules/zod/')) return 'validation'
        },
      },
    },
  },
})
