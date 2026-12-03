import { loadEnv } from 'vite'

import { DEFAULT_API_PROXY_TARGET } from '../vite.config.ts'

// Public and outside /api, so it is asked directly rather than through the proxy.
const HEALTH_PATH = '/actuator/health'

// Playwright's globalSetup: fails the run up front, with a clear message,
// when the backend the dev server proxies to isn't running.
export default async function checkBackendIsUp() {
  // Reads API_PROXY_TARGET the way the dev server does, from the environment
  // or a .env file.
  const env = loadEnv('development', process.cwd(), '')
  const healthUrl = new URL(
    HEALTH_PATH,
    env.API_PROXY_TARGET || DEFAULT_API_PROXY_TARGET,
  )

  const response = await fetch(healthUrl).catch(() => undefined)

  if (!response?.ok) {
    const answer = response ? `status ${response.status}` : 'no answer'
    throw new Error(
      `The backend isn't up: ${healthUrl.href} gave ${answer}. ` +
        'End-to-end tests need the JobTracker API running locally; ' +
        'start it and rerun npm run test:e2e.',
    )
  }
}
