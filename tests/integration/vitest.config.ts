import { defineConfig } from 'vitest/config'

// Single source of truth for the integration suites. Every suite is named
// *.integration.test.ts and runs against a live stack, so timeouts are generous.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['**/*.integration.test.ts'],
    exclude: ['node_modules/**'],
    testTimeout: 30_000,
    hookTimeout: 30_000
  }
})
