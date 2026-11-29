import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Dev: the UI runs on :5173 and proxies API calls to the FastAPI backend on :8000
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8000', changeOrigin: true },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
