import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: ['es2020', 'chrome90', 'firefox88', 'safari14'],
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react':   ['react', 'react-dom'],
          'vendor-query':   ['@tanstack/react-query'],
          'vendor-zustand': ['zustand'],
          'vendor-ui':      ['@radix-ui/react-dialog', 'class-variance-authority', 'clsx', 'tailwind-merge'],
          'async-mermaid':  ['mermaid'],
          'async-charts':   ['recharts'],
          'async-markdown': ['react-markdown'],
        },
      },
    },
  },
})
