import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./test/setup.ts'],
    testTimeout: 15000,
    hookTimeout: 15000,
    // Test files share one real Postgres database with no per-test isolation
    // (cleanupDatabase() truncates every table), so files must run one at a time.
    fileParallelism: false,
  },
});
