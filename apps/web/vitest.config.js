// vitest.config.js
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // The real-crypto e2e suite (src/lib/e2e.test.ts) can exceed vitest's
    // 5 s default on the webhost VM under host load (4/10 timed out on a
    // rerun-green push, 2026-12-18). Raise the ceiling; tests that pass in
    // milliseconds are unaffected.
    testTimeout: 30_000,
    include: ['src/**/*.test.{js,ts}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/lib/**', 'src/scripts/**'],
    },
  },
})
