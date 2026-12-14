import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        // Mặc định trỏ về cổng 8090 (tránh xung đột cổng 8080 trên máy Windows)
        target: process.env.VITE_API_TARGET ?? 'http://localhost:8090',
        changeOrigin: true,
      },
    },
  },
})
