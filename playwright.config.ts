import { defineConfig, devices } from '@playwright/test';

import { findFreePort } from './e2e/freePort.ts';
import { E2E_RUNS_DIR } from './e2e/pruneOldRuns.ts';
import { E2E_MODE } from './vite.config.ts';

// The host must be localhost: the backend's refresh cookie is Secure, and
// browsers drop it on any other plain-HTTP host.
const E2E_SERVER_HOST = 'localhost';
// Beside the dev server's 5173, so a run never reuses a server that reloads
// pages when files change; another free port when something else holds it.
const PREFERRED_E2E_SERVER_PORT = 5174;

// Chosen once by the runner; its workers load this config again and inherit it.
process.env.E2E_SERVER_PORT ??= String(
  await findFreePort({
    preferred: PREFERRED_E2E_SERVER_PORT,
    host: E2E_SERVER_HOST,
  }),
);
const E2E_SERVER_PORT = process.env.E2E_SERVER_PORT;
const E2E_SERVER_URL = `http://${E2E_SERVER_HOST}:${E2E_SERVER_PORT}`;

// Each run keeps its traces in a folder of its own, so a rerun never deletes a
// failure's. Set once by the runner; its workers inherit it.
const RUN_ID = (process.env.E2E_RUN_ID ??= new Date()
  .toISOString()
  .replaceAll(':', '-'));

// End-to-end tests run only on a developer's machine, against the real
// backend; CI never runs them.
export default defineConfig({
  testDir: './e2e',
  outputDir: `${E2E_RUNS_DIR}/${RUN_ID}`,
  globalSetup: [
    './e2e/pruneOldRuns.ts',
    './e2e/checkBackendIsUp.ts',
    './e2e/checkApiSchemaIsCurrent.ts',
  ],
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: E2E_SERVER_URL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --mode ${E2E_MODE} --port ${E2E_SERVER_PORT} --strictPort`,
    url: E2E_SERVER_URL,
    reuseExistingServer: false,
  },
});
