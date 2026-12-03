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
