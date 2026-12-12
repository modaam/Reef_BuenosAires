// Verification tests only (run from /Users/mobzy/Reef/app):
//   npx vitest run --config verification/vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node', include: ['verification/**/*.test.ts'], testTimeout: 1_800_000, hookTimeout: 120_000 },
});
