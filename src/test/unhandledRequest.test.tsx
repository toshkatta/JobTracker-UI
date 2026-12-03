import { expect, it } from 'vitest';

// `it.fails` passes only if the test fails. The request itself gets an answer
// (MSW's 500, never the real backend's 401), so the only thing that can fail
// this test is the check in setupBrowser.ts for requests no handler matched.
it.fails('fails a test that makes a request no handler matches', async () => {
  const response = await fetch('/api/users/me');

  expect(response.status).toBe(500);
});
