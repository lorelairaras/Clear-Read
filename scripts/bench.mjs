/** Runs the test sets and prints totals. Works the same on Windows, macOS and Linux. */
import { spawnSync } from 'node:child_process';

const result = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run'], { stdio: 'inherit', env: { ...process.env, BENCH: '1' } });
process.exit(result.status ?? 1);
