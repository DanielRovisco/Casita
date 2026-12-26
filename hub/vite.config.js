import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' para o site funcionar numa subpasta (GitHub Pages: /Casita/)
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { minify: 'terser' },
})
