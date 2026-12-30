# JobTracker UI

[![CI](https://github.com/toshkatta/JobTracker-UI/actions/workflows/ci.yml/badge.svg)](https://github.com/toshkatta/JobTracker-UI/actions/workflows/ci.yml)

A web app for keeping track of the jobs you've applied to: where each application stands, and the notes that go with it. It is a React and TypeScript single-page app, and the front end for my [JobTracker API](https://github.com/toshkatta/JobTracker).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/list-dark.png">
  <img alt="The list of job applications: a grid of cards with company, position, status, dates and salary, under a search box, filters and a sort control" src="docs/images/list-light.png">
</picture>

## Why I built it

I built this project to get better at AI-first development, using [Matt Pocock's skills](https://github.com/mattpocock/skills) for Claude Code, and to learn TanStack Query and TanStack Router. It also gives my API, built the same way, a real front end.

## Features

- **Job applications**: create, edit and delete them, each with a company, position, status, the date you applied and an optional salary
- **Finding things**: search by company or position, filter by status, dates, salary or important notes, and sort by any field on the card. The view is kept in the URL, so reloading, bookmarking and the back button all work.
- **Notes**: a timeline of notes on each job application, with the important ones flagged
- **Accounts**: registration and login, with a session that survives a reload and stays in step across browser tabs
- **Unsaved changes**: the app asks before you leave a half-filled job application or note
- **Light and dark themes**, and a layout that works on a phone

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/detail-dark.png">
  <img alt="A job application's page: its details on the left, its notes and a box for a new note on the right" src="docs/images/detail-light.png">
</picture>

## Tech stack

| Area          | Technology                                                                   |
| ------------- | ---------------------------------------------------------------------------- |
| App           | React 19, TypeScript, Vite                                                   |
| Routing       | TanStack Router, with typed search params for the list's filters and sorting |
| Server data   | TanStack Query, with `openapi-fetch` typed from the API's OpenAPI document   |
| Forms         | React Hook Form, Zod                                                         |
| UI            | CSS Modules, Base UI for the select, popover and tooltip                     |
| Tests         | Vitest in a real browser, MSW, and Playwright for the end-to-end tests       |
| Checks and CI | oxlint with custom rules, stylelint, Prettier, GitHub Actions                |

## Design decisions

- [Feature folders and no global store](docs/adr/0001-feature-folders-and-no-global-store.md): nearly all the state is server data, which TanStack Query already caches.
- [Access token in memory, refresh token in an httpOnly cookie](docs/adr/0002-session-tokens-memory-and-cookie.md): scripts can't read the refresh token, and a lock shared by all tabs keeps two tabs from using the same refresh token.
- [The API is always called on the same origin](docs/adr/0003-same-origin-api-no-cors.md): this lets the cookie be `SameSite=Strict`, with no CORS setup.
- [The select and the tooltip are built on Base UI](docs/adr/0004-base-ui-for-select-and-tooltip.md): it handles the keyboard and accessibility, and leaves the look to the app.

## How it was built

The work was planned before it was coded, and the planning is in the repo:

- **A shared language**: [`GLOSSARY.md`](GLOSSARY.md) defines the words that the code, the tickets and the API all use.
- **Specs and tickets**: the features have specs, split into small tickets, in [`.scratch/`](.scratch).
- **Standards**: [`CLAUDE.md`](CLAUDE.md), [`CODING_STANDARDS.md`](CODING_STANDARDS.md) and [`docs/`](docs) tell the AI agent how to write, test and review the code.
- **Pull requests**: after the initial setup, each ticket reached `main` through its own pull request, after a review and with CI passing. After a ticket, I often turned what had gone wrong into a new rule or an automated check.

What I learned is how to make those pieces work together: splitting a project into tickets that an agent can finish, writing down the rules it should follow, and relying on tests and reviews to check the result. I also learned to use TanStack Query and TanStack Router in a complete app.

## Getting started

You need:

- Node 26 (pinned in `.nvmrc`; with nvm, run `nvm use`)
- the [JobTracker API](https://github.com/toshkatta/JobTracker#getting-started) running on `http://localhost:8081`. The checks, the build and `npm test` work without it.

```sh
git clone https://github.com/toshkatta/JobTracker-UI.git
cd JobTracker-UI
npm ci
npm run dev
```

Open `http://localhost:5173` (or whichever port Vite prints) and create an account. Use `localhost`, not an IP address or another hostname: browsers accept the API's `Secure` login cookie over plain HTTP only there, so anywhere else a reload logs you out.

To start with some data instead, run this in a second terminal while the dev server is running on port 5173:

```sh
npm run seed:demo
```

Then log in as `demo@example.com` with the password `correct-horse-battery`. Running it again resets that account's job applications.

### Settings

If the API runs somewhere else, set these as environment variables or in a `.env` file (copy `.env.example`):

| Variable           | Default                      | Used by                                             |
| ------------------ | ---------------------------- | --------------------------------------------------- |
| `API_PROXY_TARGET` | `http://localhost:8081`      | `npm run dev`: where the dev server proxies `/api`  |
| `OPENAPI_URL`      | `http://localhost:8081/docs` | `npm run gen:api`: where the OpenAPI document lives |

## Scripts

| Script              | What it does                                                    |
| ------------------- | --------------------------------------------------------------- |
| `npm run dev`       | Starts the dev server with hot reload                           |
| `npm run build`     | Type-checks and builds the production bundle into `dist/`       |
| `npm run check`     | Runs the linters, the format check and type checking            |
| `npm run format`    | Formats the code and sorts imports                              |
| `npm test`          | Runs the unit, lint rule and browser tests; needs Google Chrome |
| `npm run test:e2e`  | Runs the end-to-end tests against the running API               |
| `npm run seed:demo` | Resets the demo account's data                                  |

CI runs the checks, the build and `npm test` on every pull request. The browser tests render the app's real routes against a fake API whose types come from the real one's OpenAPI document.

[`docs/development.md`](docs/development.md) covers the rest: the other scripts, running and debugging tests, and updating the API types.

## License

[MIT](LICENSE)
