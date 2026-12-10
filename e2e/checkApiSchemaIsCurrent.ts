import { spawnSync } from 'node:child_process';

// Playwright's globalSetup, after checkBackendIsUp: fails the run when the
// committed API schema is behind the running backend. The backend doesn't
// commit its OpenAPI document, so this is the one place the two meet.
export default function checkApiSchemaIsCurrent() {
  const result = spawnSync('node', ['scripts/genApi.js', '--check'], {
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    throw new Error(
      'The committed API schema is behind the backend; see the message above.',
    );
  }
}
