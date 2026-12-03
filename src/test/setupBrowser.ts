import { afterEach, beforeAll } from 'vitest'

import { worker } from './worker.ts'

beforeAll(async () => {
  // A request no handler matches fails as a network error instead of passing
  // through, so a test never reaches a real backend through the dev proxy.
  await worker.start({ onUnhandledFrame: 'error', quiet: true })
})

afterEach(() => {
  worker.resetHandlers()
})
