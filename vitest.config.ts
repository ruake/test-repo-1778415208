import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  root: 'artifacts/open-interview',
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'artifacts/open-interview/src') },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['../../tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: { lines: 60, functions: 60, branches: 55, statements: 60 },
      exclude: ['node_modules/**', 'dist/**', 'tests/**', '**/*.config.*', '**/types.ts', 'pipeline/**', 'scripts/**'],
    },
  },
})
