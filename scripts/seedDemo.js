// Resets the demo User to the data in demoData.js: registers the account the
// first time, deletes its Job Applications (their Notes go with them), and
// creates them again. Run it before each demo. It talks to the API through
// the dev server, as the app does (ADR 0003), so both must be running.
import { DEMO_JOB_APPLICATIONS } from './demoData.js';

const DEV_SERVER_URL = 'http://localhost:5173';
const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'correct-horse-battery';

const PAGE_SIZE = 100;
const DAY_MS = 24 * 60 * 60 * 1000;

class ExplainedError extends Error {}

try {
  await ensureDemoAccount();
  const accessToken = await logIn();
  const deletedCount = await deleteAllJobApplications(accessToken);
  const { jobApplicationCount, noteCount } = await createDemoData(accessToken);
  console.log(
    `${DEMO_EMAIL}: deleted ${deletedCount} job applications, created ${jobApplicationCount} with ${noteCount} notes.`,
  );
  console.log(
    `Log in at ${DEV_SERVER_URL} with the password ${DEMO_PASSWORD}.`,
  );
} catch (error) {
  if (!(error instanceof ExplainedError)) {
    throw error;
  }
  console.error(error.message);
  process.exitCode = 1;
}

// Registers the demo account unless it already exists (409).
async function ensureDemoAccount() {
  const { status } = await callApi({
    method: 'POST',
    path: '/api/auth/register',
    body: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  if (status !== 201 && status !== 409) {
    throw new ExplainedError(
      `Couldn't register ${DEMO_EMAIL} (status ${status}).`,
    );
  }
}

async function logIn() {
  const { status, body } = await callApi({
    method: 'POST',
    path: '/api/auth/login',
    body: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  if (status !== 200) {
    throw new ExplainedError(
      `Couldn't log in as ${DEMO_EMAIL} (status ${status}). If its password was changed, delete the account in the backend and run this again.`,
    );
  }
  return body.accessToken;
}

async function deleteAllJobApplications(accessToken) {
  const { body } = await expectStatus({
    status: 200,
    request: {
      method: 'GET',
      path: `/api/job-applications?size=${PAGE_SIZE}`,
      accessToken,
    },
  });
  for (const { id } of body.content) {
    await expectStatus({
      status: 204,
      request: {
        method: 'DELETE',
        path: `/api/job-applications/${id}`,
        accessToken,
      },
    });
  }
  // Deleting moves the rest up, so the next first page holds what's left.
  return body.page.totalElements > body.content.length
    ? body.content.length + (await deleteAllJobApplications(accessToken))
    : body.content.length;
}

// Oldest first, so sorting by last updated puts the longest-applied first.
async function createDemoData(accessToken) {
  const now = Date.now();
  const oldestFirst = DEMO_JOB_APPLICATIONS.toSorted(
    (a, b) => b.appliedDaysAgo - a.appliedDaysAgo,
  );
  let noteCount = 0;
  for (const { notes, appliedDaysAgo, appliedAt, ...fields } of oldestFirst) {
    const { body: jobApplication } = await expectStatus({
      status: 201,
      request: {
        method: 'POST',
        path: '/api/job-applications',
        accessToken,
        body: {
          ...fields,
          appliedOn: appliedOnFor({ now, appliedDaysAgo, appliedAt }),
        },
      },
    });
    for (const note of notes) {
      await createNote({ accessToken, jobApplication, note });
      noteCount += 1;
    }
  }
  return { jobApplicationCount: oldestFirst.length, noteCount };
}

// A note with `edit` is changed after it's created, so it shows as updated.
async function createNote({ accessToken, jobApplication, note }) {
  const path = `/api/job-applications/${jobApplication.id}/notes`;
  const created = {
    content: note.content,
    important: note.isImportant ?? false,
  };
  const { body } = await expectStatus({
    status: 201,
    request: { method: 'POST', path, accessToken, body: created },
  });
  if (note.edit === undefined) {
    return;
  }
  await expectStatus({
    status: 200,
    request: {
      method: 'PUT',
      path: `${path}/${body.id}`,
      accessToken,
      body: {
        content: note.edit.content ?? created.content,
        important: note.edit.isImportant ?? created.important,
      },
    },
  });
}

// That many days before now, at the given UTC time of day.
function appliedOnFor({ now, appliedDaysAgo, appliedAt }) {
  const day = new Date(now - appliedDaysAgo * DAY_MS)
    .toISOString()
    .slice(0, 10);
  return `${day}T${appliedAt}:00Z`;
}

async function expectStatus({ status, request }) {
  const answer = await callApi(request);
  if (answer.status !== status) {
    throw new ExplainedError(
      `${request.method} ${request.path} answered ${answer.status}, not ${status}: ${JSON.stringify(answer.body)}`,
    );
  }
  return answer;
}

async function callApi({ method, path, body, accessToken }) {
  const response = await fetch(new URL(path, DEV_SERVER_URL), {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(accessToken !== undefined && {
        Authorization: `Bearer ${accessToken}`,
      }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new ExplainedError(
      `Can't reach ${DEV_SERVER_URL}. Start the dev server (npm run dev) and the backend.`,
    );
  });
  return { status: response.status, body: await readBody(response) };
}

// The dev server answers with plain text when it can't reach the backend.
async function readBody(response) {
  const text = await response.text();
  try {
    return text === '' ? undefined : JSON.parse(text);
  } catch {
    return text;
  }
}
