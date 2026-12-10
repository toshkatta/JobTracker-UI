import { defineConfig, devices } from '@playwright/test';

// Vite's default port. The host must be localhost: the backend's refresh
// cookie is Secure, and browsers drop it on any other plain-HTTP host.
const DEV_SERVER_PORT = 5173;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;

// End-to-end tests run only on a developer's machine, against the real
// backend; CI never runs them.
export default defineConfig({
  testDir: './e2e',
  globalSetup: [
    './e2e/checkBackendIsUp.ts',
    './e2e/checkApiSchemaIsCurrent.ts',
  ],
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: DEV_SERVER_URL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --port ${DEV_SERVER_PORT} --strictPort`,
    url: DEV_SERVER_URL,
    reuseExistingServer: true,
  },
});
