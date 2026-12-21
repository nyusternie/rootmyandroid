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
      // Phase 0 floor + Phase 1 ratchet (coverage plan, admin handoff
      // 2026-12-21, docs receipt in the admin repo; owner order: 18%
      // was ENTIRELY UNACCEPTABLE — target above 80%, then 90%). The floor
      // is the honest measured level of the last delivered phase —
      // Phase 0 set 18/18 (the 2026-12-21 baseline); Phase 1 (lib
      // stragglers: harness-relay 293 lines → 100%) delivered 23.13%
      // lines / 81.18% functions and raised the floor to 23/80 in the same
      // commit; Phase 2's DOM waves (support.ts 1605 lines → 83%,
      // harness.ts 654 lines → 98.6%, scan.ts 584 lines → 92%,
      // guardian.ts 442 lines → 95.8%, terminal.ts 414 lines → 93.4%,
      // account.ts 341 lines → 96%, audit.ts 312 lines → 94%,
      // deposit.ts 245 lines → 99.4%, analytics.ts 234 lines → 82.5%)
      // delivered 82.33% lines — past the owner's 80% floor. Phase 3
      // (checkout 95.9%, guru 91.5%, payment 100%, app-detail ~96%,
      // downloads ~98%, referral ~97%, telemetry ~92%) delivered 91.87%
      // — past the owner's 90% target — and raised the ratchet to 91/80.
      // RATCHET RULE: every phase raises the floor to its delivered
      // level, NEVER lowers it; never delete a test to go green.
      thresholds: { lines: 91, functions: 80 },
    },
  },
})
