import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { pages } from './build/pages-plugin.ts'
import { pwa } from './build/pwa-plugin.ts'

export default defineConfig({
  plugins: [react(), pages(), pwa()],
  server: { port: 5180 },
  preview: { port: 5190 },
})
