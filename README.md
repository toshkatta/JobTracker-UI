# JobTracker UI

[![CI](https://github.com/toshkatta/JobTracker-UI/actions/workflows/ci.yml/badge.svg)](https://github.com/toshkatta/JobTracker-UI/actions/workflows/ci.yml)

The web front end for JobTracker, an app for keeping track of your job applications and the notes that go with them. It is a React and TypeScript single-page app built with Vite, TanStack Router and TanStack Query, and it talks to the JobTracker API.

## Prerequisites

- Node 26 (the version is pinned in `.nvmrc`; with nvm, run `nvm use`)
- npm, which comes with Node

## Running the app

```sh
npm ci
npm run dev
```

Open the app at `http://localhost:5173` (or whichever port Vite prints). Always use `localhost`, never a LAN IP or a custom hostname: the backend's refresh cookie is `Secure`, and browsers accept a `Secure` cookie over plain HTTP only on `localhost`. On any other host, login appears to work and the next reload logs you out.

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
| `npm test`             | Runs the unit and browser tests once, headless                                    |
| `npm run test:unit`    | Runs only the unit tests                                                          |
| `npm run test:browser` | Runs only the browser tests                                                       |

## Tests

```sh
npx playwright install chromium   # once, to get the browser the tests run in
npm test
```

There are two levels, both run by Vitest:

- **Unit** (`unit` project, Node): pure functions in a feature's `domain` folder, in `*.test.ts` files beside them.
- **Browser** (`browser` project, headless Chromium through Playwright): routes rendered for real with `vitest-browser-react`, in `*.test.tsx` files. A test mounts the app's real route tree at a URL with `renderRoute` from `src/test/renderRoute.tsx`, which gives every test its own query cache (no retries) and in-memory history, then asserts on what a user sees, queried by role and accessible name.
