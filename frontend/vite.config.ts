import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// The '/api' proxy lets the dev server talk to the Rust backend on :3005 with no CORS fuss.
// `npm run build` emits a standard static bundle to dist/ (host it anywhere, e.g. `npm run preview`).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:3005',
    },
  },
})
