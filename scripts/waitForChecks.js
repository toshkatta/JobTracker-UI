// Waits for every GitHub check on the commit checked out here, prints how each
// ended, and fails unless all passed. `gh pr checks --watch` follows the pull
// request instead, whose last push may be another commit.
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const POLL_MS = 15_000;
// CI takes about 4 minutes, and a runner can take several to be found.
const LIMIT_MS = 20 * 60_000;
const ANSWER_LIMIT_MS = 30_000;
const PASSED = new Set(['success', 'neutral', 'skipped']);

const commit = run({ command: 'git', args: ['rev-parse', 'HEAD'] });
const shortCommit = commit.slice(0, 7);
if (askGitHub(`commits/${commit}`) === undefined) {
  console.error(
    `GitHub has no answer about ${shortCommit}. Is it pushed, and does \`gh auth status\` pass?`,
  );
  process.exit(1);
}
const requiredNames = (askGitHub('rules/branches/main') ?? [])
  .filter(({ type }) => type === 'required_status_checks')
  .flatMap(({ parameters }) => parameters.required_status_checks)
  .map(({ context }) => context);
if (requiredNames.length === 0) {
  console.error("Couldn't read which checks main requires.");
  process.exit(1);
}

console.log(`Waiting for the checks on ${shortCommit}`);
const checks = await waitForChecks();
checks.forEach(({ name, status, conclusion }) => {
  console.log(`${name}: ${conclusion ?? status}`);
});
const missingNames = getMissingNames(checks);
missingNames.forEach((name) => {
  console.log(`${name}: not started`);
});
// Not console.error: through a pipe, that could come before the results.
if (checks.some(hasFailed)) {
  console.log(`A check failed on ${shortCommit}.`);
  process.exitCode = 1;
} else if (!areFinished(checks)) {
  console.log(
    `Not finished on ${shortCommit} after ${LIMIT_MS / 60_000} minutes. Run this again.`,
  );
  process.exitCode = 1;
} else {
  console.log(`All passed on ${shortCommit}.`);
}

async function waitForChecks() {
  const deadline = Date.now() + LIMIT_MS;
  let latest = getChecks() ?? [];
  while (!areFinished(latest) && Date.now() < deadline) {
    await sleep(POLL_MS);
    // Without an answer, what the last one said still holds.
    latest = getChecks() ?? latest;
  }
  return latest;
}

function getChecks() {
  return askGitHub(`commits/${commit}/check-runs?per_page=100`)?.check_runs;
}

// The required ones have to be there: GitHub lists a check once it's created.
function areFinished(candidates) {
  return (
    getMissingNames(candidates).length === 0 &&
    candidates.every(({ status }) => status === 'completed')
  );
}

function getMissingNames(candidates) {
  const names = new Set(candidates.map(({ name }) => name));
  return requiredNames.filter((name) => !names.has(name));
}

function hasFailed({ status, conclusion }) {
  return status === 'completed' && !PASSED.has(conclusion);
}

function askGitHub(path) {
  try {
    return JSON.parse(
      run({ command: 'gh', args: ['api', `repos/{owner}/{repo}/${path}`] }),
    );
  } catch {
    return undefined;
  }
}

function run({ command, args }) {
  return execFileSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: ANSWER_LIMIT_MS,
  }).trim();
}
