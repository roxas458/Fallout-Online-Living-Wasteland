import { defineConfig } from 'vite'
import { resolve } from 'node:path'
export default defineConfig({
  root: 'apps/client',
  publicDir: resolve('assets'),
  build: { outDir: resolve('dist'), emptyOutDir: true, chunkSizeWarningLimit: 850 },
})
