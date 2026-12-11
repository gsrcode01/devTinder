import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  preview: { proxy: { "/api": { target: "http://localhost:3000", rewrite: (path) => path.slice(4) } } },\n  plugins: [
    react(),
    tailwindcss(),
  ],
})

\n\n