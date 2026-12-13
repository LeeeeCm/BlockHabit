import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { projectUiStyles } from './projectUiStyles.mjs'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  plugins: [react()],
  css: { postcss: { plugins: [projectUiStyles] } },
  build: {
    // Keep the generated tokens readable for consumers who use only the CSS.
    cssMinify: false,
    lib: {
      entry: 'src/build-entry.ts',
      formats: ['es'],
      fileName: () => 'index.js',
      cssFileName: 'styles'
    },
    rollupOptions: {
      external: (id) => /^(react|react-dom)(\/|$)/.test(id)
    }
  }
})
