import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  test: {
    environment: 'jsdom',

    globals: false,

    setupFiles: ['./src/test/setup.js'],

    include: [
      'src/**/*.test.{js,jsx}',
    ],

    clearMocks: true,

    restoreMocks: true,

    coverage: {
      provider: 'v8',

      reporter: [
        'text',
        'html',
        'json-summary',
      ],

      include: [
        'src/**/*.{js,jsx}',
      ],

      exclude: [
        'src/test/**',
        'src/**/*.test.{js,jsx}',
        'src/main.jsx',
      ],
    },
  },
})