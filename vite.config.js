import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/raeco-map-6/',
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
  },
})

