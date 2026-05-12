import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['artifacts/open-interview/src/**/*.{ts,tsx}'],
    plugins: {
      react,
      'react-hooks': reactHooks,
    },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'react/prop-types': 'off',
      'react/no-unknown-property': ['error', { ignore: ['cmdk-input-wrapper'] }],
    },
    settings: {
      react: { version: 'detect' },
    },
  },
  {
    ignores: ['node_modules/**', '**/dist/**', 'pipeline/**', 'tests/**', 'scripts/**', '**/*.config.*', '.local/**', 'kiro-cli/**', 'lib/**', '**/public/sw.js', '.agents/**', '.cache/**', 'playwright-report/**', 'test-results/**', '**/*.d.ts', 'artifacts/mockup-sandbox/**'],
  },
]
