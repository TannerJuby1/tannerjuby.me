import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      'server-only': new URL('./test-utils/server-only.ts', import.meta.url)
        .pathname
    }
  },
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['components/**/*.test.tsx', 'app/**/*.test.{ts,tsx}'],
    css: { modules: { classNameStrategy: 'non-scoped' } }
  }
})
