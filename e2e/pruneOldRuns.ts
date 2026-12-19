import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

// Where each run's traces go, one folder per run named by its start time.
export const E2E_RUNS_DIR = 'test-results/e2e';
// Enough to look back at a failure after rerunning a few times.
const RUNS_KEPT = 5;

// Playwright's globalSetup: makes room for this run's folder, which doesn't
// exist yet, among the newest. The folder names sort by time, oldest first.
export default function pruneOldRuns() {
  if (!existsSync(E2E_RUNS_DIR)) {
    return;
  }
  const runs = readdirSync(E2E_RUNS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const run of runs.slice(0, -(RUNS_KEPT - 1))) {
    rmSync(join(E2E_RUNS_DIR, run), { recursive: true, force: true });
  }
}
