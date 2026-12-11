import { expect, it } from 'vitest';

// `it.fails` passes only if the test fails. The request is answered (MSW's
// 500), so only setupBrowser.ts's unhandled-request check can fail it.
it.fails('fails a test that makes a request no handler matches', async () => {
  const response = await fetch('/api/users/me');

  expect(response.status).toBe(500);
});
