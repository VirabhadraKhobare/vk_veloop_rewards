import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Local avatar uploads are served by the API server (express static /uploads).
  server: {
    proxy: {
      '/uploads': 'http://localhost:5000',
    },
  },
})
