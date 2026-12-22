import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      'virtual:pwa-register/react': resolve(__dirname, 'tests/support/pwaRegister.ts'),
    },
  },
  test: {
    // A test that needs the DOM asks for it with a `@vitest-environment jsdom` comment.
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    exclude: [...configDefaults.exclude, '.stryker-tmp/**'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      reporter: ['text', 'html'],
      exclude: ['**/*.d.ts', 'src/main.tsx'],
      thresholds: {
        autoUpdate: (value: number) => Math.floor(value),
        lines: 91,
        branches: 89,
        functions: 87,
        statements: 90,
      },
    },
  },
})
