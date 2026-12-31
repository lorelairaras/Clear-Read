import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: process.env.BENCH ? ['tests/unit/bench.report.ts'] : ['tests/unit/**/*.test.{ts,tsx}'], silent: false },
});
