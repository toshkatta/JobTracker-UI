# JobTracker UI

[![CI](https://github.com/toshkatta/JobTracker-UI/actions/workflows/ci.yml/badge.svg)](https://github.com/toshkatta/JobTracker-UI/actions/workflows/ci.yml)

The web front end for JobTracker, an app for keeping track of your job applications and the notes that go with them. It is a React and TypeScript single-page app built with Vite, TanStack Router and TanStack Query, and it talks to the JobTracker API.

## Prerequisites

- Node 26 (the version is pinned in `.nvmrc`; with nvm, run `nvm use`)
- npm, which comes with Node
- The JobTracker API (the backend) running locally on port 8081, for `npm run dev`, `npm run gen:api` and the end-to-end tests. Everything else (checks, unit and browser tests, the build) works without it.

## Running the app

```sh
npm ci
npm run dev
```

Open the app at `http://localhost:5173` (or whichever port Vite prints). Always use `localhost`, never a LAN IP or a custom hostname: the backend's refresh cookie is `Secure`, and browsers accept a `Secure` cookie over plain HTTP only on `localhost`. On any other host, login appears to work and the next reload logs you out.

The dev server exposes its query cache to the TanStack Query devtools browser extension (Chrome, Firefox or Edge; linked from [TanStack's devtools page](https://tanstack.com/query/latest/docs/framework/react/devtools)), as `window.__TANSTACK_QUERY_CLIENT__`: every query and mutation, its cache key, data and state, in the browser's DevTools. Production builds don't expose it.

To log in locally, use the dev account: `dev@example.com` with the password `correct-horse-battery`. `npm run screenshot -- <path> --login` registers it the first time it runs. Until then, create it through the API:

```sh
curl -X POST http://localhost:5173/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"dev@example.com","password":"correct-horse-battery"}'
```

### Demo data

`npm run seed:demo` resets the demo account, `demo@example.com` with the password `correct-horse-battery`, to a known set of job applications at real companies and their notes: every status, a salary of 0 and unset ones, long text that wraps, important and edited notes, and job applications without notes. It registers the account the first time, then deletes its job applications and creates them again, with dates counted back from today, so run it before each demo. It needs the dev server and the backend running. The data is in `scripts/demoData.js`. `npm run screenshot -- <path> --demo` captures a page logged in as it.

## Talking to the API

The app calls the API on its own origin: every request goes to `/api/...`, and the Vite dev server proxies `/api` to the backend (ADR 0003, so no CORS). Cookie paths and domains pass through unchanged. With the backend running, the home page shows what `GET /api/users/me` answered (status 401 until you're signed in).

Settings come from environment variables, or from a `.env` file (not committed; copy `.env.example`):

| Variable           | Default                      | Used by                                             |
| ------------------ | ---------------------------- | --------------------------------------------------- |
| `API_PROXY_TARGET` | `http://localhost:8081`      | `npm run dev`: where the dev server proxies `/api`  |
| `OPENAPI_URL`      | `http://localhost:8081/docs` | `npm run gen:api`: where the OpenAPI document lives |

### Generated API types

The API client (`src/shared/api/client.ts`) is typed from `src/shared/api/schema.d.ts`, which `npm run gen:api` generates from the backend's OpenAPI document with `openapi-typescript`. The schema is committed, so nothing else needs the backend. Rerun `gen:api` against a dev backend (the `prod` profile turns the docs off) whenever the API changes, then run `npm run check`: any code or test fake that no longer matches the API fails type checking. `npm run check:api` tells you whether that's needed: it fails when the committed schema differs from the running backend's document, and `npm run test:e2e` runs it before its tests. `openapi-typescript` needs the TypeScript 5 compiler API, which the project's TypeScript 7 doesn't have, so it lives in its own npm workspace (`tools/gen-api`) with TypeScript 5 beside it. `npm ci` installs both, locked in the same `package-lock.json`.

## Scripts

| Script                 | What it does                                                                      |
| ---------------------- | --------------------------------------------------------------------------------- |
| `npm run dev`          | Starts the Vite dev server with hot reload                                        |
| `npm run build`        | Type-checks and builds the production bundle into `dist/`                         |
| `npm run preview`      | Serves the production build locally                                               |
| `npm run lint`         | Lints TypeScript with oxlint                                                      |
| `npm run lint:css`     | Lints CSS with stylelint                                                          |
| `npm run format`       | Formats the code with Prettier and sorts imports                                  |
| `npm run format:check` | Fails if any file isn't formatted                                                 |
| `npm run typecheck`    | Type-checks the project with TypeScript                                           |
| `npm run check`        | Runs `lint`, `lint:css`, `format:check` and `typecheck`; CI runs it on every push |
| `npm run gen:api`      | Regenerates the API types from the running backend's OpenAPI document             |
| `npm run check:api`    | Fails when the committed API types are behind the running backend's document      |
| `npm test`             | Runs the unit and browser tests once, headless                                    |
| `npm run test:unit`    | Runs only the unit tests                                                          |
| `npm run test:browser` | Runs only the browser tests                                                       |
| `npm run test:e2e`     | Runs the end-to-end tests against the running backend (local only, never in CI)   |
| `npm run wait:checks`  | Waits for CI on the commit checked out; fails unless every check passed           |

## Tests

```sh
npm test
```

It runs two browser test files at a time on your machine, which leaves cores free for other work, and as many as fit in CI. Run it whole: shards side by side compete for the same cores.

An agent runs only the test file it is changing while it works, and the full suite once per ticket, on the finished code: after the fixes from the branch's first review. CI covers the small commits after that. It asks the **User** before repeating runs to chase a random failure, and starts from the code and CI's screenshots instead.

The browser tests and `npm run screenshot` run in the installed Google Chrome, the same browser CI uses.

There are two levels, both run by Vitest:

- **Unit** (`unit` project, Node): pure functions in a feature's `domain` folder, in `*.test.ts` files beside them.
- **Browser** (`browser` project, headless Chrome through Playwright): routes rendered for real with `vitest-browser-react`, in `*.test.tsx` files. A test mounts the app's real route tree at a URL with `renderRoute` from `src/test/renderRoute.tsx`, which gives every test its own query cache (no retries) and in-memory history, then asserts on what a user sees, queried by role and accessible name.

Browser tests never reach a real backend. They fake the API with [MSW](https://mswjs.io) handlers, passed to `renderRoute` as `handlers` and reset after each test. Build them with `http` from `src/test/http.ts`, which is typed from the generated schema, so a fake with the wrong path, status or body shape fails type checking. Success bodies use `response(200).json(...)`. Errors are problem+json, so give them the `application/problem+json` content type. An API request no handler matches fails the test; MSW answers it with a 500, so it never reaches the backend.

`npm run test:on -- <commit> <test file>` runs a test from your working copy against the source of another commit, such as `main`, without touching your files. It runs in a temporary copy of that commit, and `--replace <path> <old> <new>` changes the copy first, to try a change to the source (`--patch <diff>` for a bigger one). `npm run test:on` lists its options.

A browser test's `console.log` shows only with `--silent=false`: `npx vitest run --project browser <file> --silent=false`.

When the browser tests fail in CI, the run keeps their screenshots for 14 days, as an artifact: `gh run download <run-id> -n failure-screenshots`. A test that fails at random may leave no other clue. The one from `unhandledRequest.test.tsx` is always there: that test is expected to fail.

### End-to-end tests

End-to-end tests drive the real app in Chromium with [Playwright](https://playwright.dev): the Vite dev server serves it and proxies `/api` to the real backend, so they need the backend running locally. They live in `e2e/`, run only on your machine, and are left out of `npm test` and CI.

```sh
# with the backend running on port 8081 (or wherever API_PROXY_TARGET points)
npm run test:e2e
```

Playwright starts its own dev server on `http://localhost:5174` (or another free port when 5174 is taken), beside yours on 5173, and stops it afterwards. It watches no files, so editing the code during a run can't reload a page mid-test. Before any test runs, it asks the backend's `GET /actuator/health` and stops with a clear message if the backend isn't up.

Each run keeps a failed test's trace in its own folder under `test-results/e2e/`, named by when the run started; the newest 5 runs are kept, so a failure's trace survives a rerun. Open one with `npx playwright show-trace <folder>/trace.zip`.

Each test registers a fresh **User**, and the backend limits registrations and logins per address, so a few runs within an hour start failing with `429`. Its README explains how to raise the limits on your own machine for a client's end-to-end tests.
