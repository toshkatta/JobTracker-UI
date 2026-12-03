# Project setup

Status: ready-for-agent

## Problem Statement

The JobTracker front-end repository is empty apart from a licence and the agent-skills docs. Before any **User**-facing feature (auth, **Job Applications**, **Notes**) can be built, the developer needs a working React + TypeScript app with a consistent toolchain: linting, CSS linting, formatting, type checking, a typed client for the JobTracker API, a test harness at every agreed level, and CI. Without it, each feature would make its own tooling choices, quality checks would be inconsistent, and the repo would not hold up when someone looks at it as part of a portfolio.

## Solution

A freshly scaffolded Vite + React + TypeScript app laid out the way ADR 0001 describes, with every tool configured and proven by a passing sample. The developer can start the dev server and see a placeholder page that talks to the locally running API through a same-origin proxy (ADR 0003). One command runs every static check. One command runs the unit and browser tests headless. One command regenerates the API types from the backend's OpenAPI document. A GitHub Actions workflow runs the same checks, tests and build on every push and pull request. Feature work after this spec only adds code, never tooling.

## User Stories

1. As the developer, I want to scaffold the app from the latest Vite React + TypeScript template, so that I start from the current, community-standard defaults.
2. As the developer, I want the template's demo content removed, so that the repo contains only JobTracker code.
3. As the developer, I want the existing licence, agent docs, glossary and ADRs kept intact by the scaffold, so that nothing written so far is lost.
4. As the developer, I want the Node version pinned in the repo, so that my machine, CI and any contributor use the same runtime.
5. As the developer, I want npm as the package manager with a committed lockfile, so that installs are reproducible.
6. As the developer, I want the source folders laid out by feature (app, routes, features with domain/api/ui inside, shared), so that every later feature has an obvious home.
7. As the developer, I want a placeholder home route served by file-based TanStack Router, so that routing works before any real page exists.
8. As the developer, I want a TanStack Query client provided at the app root, so that features can fetch data without extra wiring.
9. As the developer, I want React Hook Form, Zod, react-datepicker, date-fns and Sonner installed and ready, so that the first forms and notifications don't start with a library decision.
10. As the developer, I want router search params validated with Zod, so that URL state such as filters, sort and page is typed from the start.
11. As the developer, I want styles written as plain CSS, with CSS Modules for components, so that I need no preprocessor and class names never collide.
12. As the developer, I want a global stylesheet holding a minimal reset and an empty design-token file of CSS custom properties, so that the design work has a place to land.
13. As the developer, I want oxlint configured with the React, React hooks, accessibility, TypeScript and import rule sets, so that mistakes and accessibility problems are caught early and quickly.
14. As the developer, I want stylelint with the standard config, adjusted so CSS Module class names in camelCase are allowed, so that CSS is consistent without fighting the module naming.
15. As the developer, I want Prettier formatting TypeScript, CSS, JSON and Markdown, so that formatting is never debated.
16. As the developer, I want the linter and the formatter to never disagree, so that a formatted file always lints clean.
17. As the developer, I want type checking as its own script, so that type errors fail the checks even when the dev server keeps running.
18. As the developer, I want one `check` script that runs oxlint, stylelint, the Prettier check and type checking, so that a single command tells me whether the code is clean.
19. As the developer, I want `check` to fail on any lint, CSS, formatting or type error, so that no kind of problem slips through.
20. As the developer, I want a `format` script that rewrites files, so that fixing formatting takes one command.
21. As the developer, I want the API's TypeScript types generated from the backend's OpenAPI document by one script, so that request and response types never drift from the real API.
22. As the developer, I want the OpenAPI document's URL to come from an environment variable that defaults to the local backend, so that I can point generation elsewhere without editing code.
23. As the developer, I want the generated types committed, so that the repo installs, builds and runs its tests without the backend running.
24. As the developer, I want a single typed API client shared across features, so that every call is type-checked against the schema.
25. As the developer, I want the client to call the API only on the relative `/api` path, so that requests are always same-origin, as ADR 0003 requires.
26. As the developer, I want the dev server to proxy `/api` to a target taken from an environment variable that defaults to the local backend, so that I can develop against the API without CORS.
27. As the developer, I want a committed `.env.example` documenting every variable, and a gitignored `.env`, so that configuration is discoverable and local values never get committed.
28. As the developer, I want the client to have a hook point for request middleware, so that the auth spec can add tokens and refresh without restructuring the client.
29. As the developer, I want a unit test project that runs in Node, so that pure domain functions are tested quickly with a Jest-like API I already know.
30. As the developer, I want a browser test project that runs in real headless Chromium, so that component and route tests exercise real CSS, real events and browser APIs like Web Locks.
31. As the developer, I want MSW faking the API at the network level in browser tests, with handlers typed from the generated schema, so that tests don't depend on the backend and break when the API contract changes.
32. As the developer, I want a shared test helper that renders a route at a given URL with a fresh query cache and router, so that every route test starts from the same isolated state.
33. As the developer, I want one sample test for each test level, so that I have a working example to copy when writing my first real tests.
34. As the developer, I want Playwright end-to-end tests that drive the Vite dev server against my locally running backend, so that I can check whole flows against the real API.
35. As the developer, I want end-to-end tests to run only locally, so that CI doesn't need the backend.
36. As the developer, I want separate scripts for unit, browser, all non-e2e and e2e tests, so that I can run just what I'm working on.
37. As the developer, I want `test` to run unit and browser tests headless and exit, so that it works the same in my terminal and in CI.
38. As the developer, I want a GitHub Actions workflow on every push and pull request with check, test and build jobs, so that broken code is flagged before it merges.
39. As the developer, I want CI to use the pinned Node version and cache npm downloads, so that it matches my machine and runs fast.
40. As the developer, I want CI to install Playwright's Chromium for the browser tests, so that the browser test project runs there too.
41. As the developer, I want Dependabot opening weekly update pull requests for npm packages and GitHub Actions, so that dependencies stay current like the backend's do.
42. As the developer, I want the production build to pass, so that the app is always shippable even though it isn't deployed.
43. As a reviewer browsing the portfolio, I want a README explaining what the app is, how to run it against the backend, and every script, so that I can understand and run the project in minutes.
44. As a reviewer browsing the portfolio, I want a CI status badge in the README, so that I can see at a glance that the checks pass.
45. As a coding agent, I want the repo's `CLAUDE.md` to name the scripts to run before finishing work, so that I verify changes the same way the developer and CI do.

## Implementation Decisions

- **Scaffold**: the latest `create-vite` with the `react-ts` template, with React 19 and the TypeScript version the template ships. Node 26 is pinned for local use and in the package's engines field. npm is the package manager.
- **Layout (ADR 0001)**: `app` holds the root providers, router and global styles; `routes` holds thin file-based route modules; `features/<feature>/{domain,api,ui}` with a public `index`; `shared/api` (generated schema, client) and `shared/ui` (primitives, empty for now). Inside a feature, imports flow only ui → api → domain, and features import each other only through their public index. No global store.
- **Routing**: TanStack Router with file-based routes generated by its Vite plugin; the generated route tree is committed. Search params are validated with Zod. Setup adds only a placeholder home route; real routes arrive with their features.
- **Server state**: one TanStack Query client created at the app root. Default options stay at the library defaults until a feature needs otherwise.
- **Forms**: React Hook Form, Zod, `react-datepicker` and `date-fns` (the date library react-datepicker already depends on, also used for date formatting) are installed. No forms are built in this spec.
- **Notifications**: `sonner` is installed; the toaster and the shared `notify` module arrive with the auth spec (see `CLAUDE.md`, "Notifications and loading").
- **Styles**: plain CSS only. CSS Modules for component styles; one global stylesheet with a minimal reset; one design-token stylesheet of CSS custom properties, empty until the design spec fills it. No font is added yet; the font is chosen with the design.
- **Linting**: oxlint with the react, react-hooks, jsx-a11y, typescript and import plugins. Generated files (API schema, route tree) are excluded. It enforces the mechanical rules from `CODING_STANDARDS.md`: no type assertions except `as const`, no `any`, no non-null `!`, and no default exports outside tool config files. A rule oxlint can't enforce stays in the standards as a review check. Stylelint extends the standard config, with class-name rules relaxed for camelCase CSS Module classes.
- **Formatting**: Prettier for TS/TSX, CSS, JSON and Markdown; generated files excluded. `@ianvs/prettier-plugin-sort-imports` sorts imports into groups: Node built-ins, packages, `@/` imports, relative imports, CSS last.
- **Path alias**: `@/` points at `src`, in both TypeScript and Vite, so imports never climb with `../../../`. oxlint's style-only rules that overlap with Prettier stay off.
- **Scripts (the interface of this spec)**: `dev`, `build`, `preview`, `lint`, `lint:css`, `format`, `format:check`, `typecheck`, `check` (lint + lint:css + format:check + typecheck), `gen:api`, `test` (unit + browser, headless, single run), `test:unit`, `test:browser`, `test:e2e`.
- **API contract**: `gen:api` runs `openapi-typescript` against the URL in `OPENAPI_URL` (default `http://localhost:8081/docs`; the backend serves its document at `/docs`, not springdoc's default `/v3/api-docs`, and not under `/api`, so it is fetched directly rather than through the proxy) and writes the schema into `shared/api`. The schema is committed and regenerated by hand when the backend changes. The backend turns its docs off in the `prod` profile, so `gen:api` runs against a dev backend. The backend's paths already include `/api`, so the `openapi-fetch` client is created without a base URL and requests stay same-origin. An `openapi-react-query` instance wraps the client for features to build queries and mutations on. The client exposes `openapi-fetch`'s middleware mechanism for the auth spec to use.
- **Generated types are the contract**: the generated response types are strict, with every field the server always sends required and `salary` typed `number | null`. The backend marks them so in its OpenAPI document (`jobtracker/.scratch/response-schema-required/issues/01-response-fields-required.md`, done). Features use the generated types directly, with no runtime parsing of responses. Successful responses are documented under `application/json` and errors under `application/problem+json`, so typed MSW helpers use those content keys.
- **Error handling branches on status**: every backend error, 401 included, is `application/problem+json` with `title`, `status` and `detail` (plus `errors` on validation failures). Client conventions branch on `response.status`, never on whether `error` is set or on its title, so there is one rule for every error.
- **Dev proxy**: the Vite dev server proxies `/api` to `API_PROXY_TARGET` (default `http://localhost:8081`), without rewriting cookie paths or domains. Both variables are documented in `.env.example`; `.env` is gitignored.
- **Open the app on `localhost`**: the backend's refresh cookie is always `Secure`. Browsers accept that over plain HTTP only on `localhost`, so on a LAN IP or a custom dev hostname login appears to work and the next reload logs the **User** out. The README says to open the app at `http://localhost:<port>`, and Playwright's `baseURL` uses `localhost`.
- **Test harness**: Vitest with two projects. `unit` runs in Node and covers `domain` code. `browser` uses Vitest browser mode with the Playwright Chromium provider and `vitest-browser-react`, plus MSW started in the browser with handlers typed from the generated schema. A shared `renderRoute` helper mounts the real route tree at a given URL with a fresh QueryClient (no retries in tests) and memory history, and resets MSW handlers between tests. Playwright end-to-end tests live in their own folder, use a `localhost` `baseURL`, and expect the Vite dev server and the backend to be running. The backend's public `GET /actuator/health` (outside `/api`, so not proxied) can serve as a "backend is up" precheck.
- **CI**: one GitHub Actions workflow triggered on push and pull request, with Node from the pinned version and npm caching. Jobs: `check`, `test` (installs Playwright Chromium first), `build`. No e2e job, and nothing is published anywhere.
- **Dependabot**: weekly updates for npm and GitHub Actions.
- **Docs**: the README covers purpose, prerequisites (Node, a running backend), running against the backend, every script and the CI badge. `CLAUDE.md` gains a short section naming `check` and `test` as the commands to run before finishing work.

## Testing Decisions

- **What makes a good test**: it exercises behaviour through the highest available seam and asserts only on what a **User** would see or what a script outputs, never on internals. A good test survives a refactor that doesn't change behaviour.
- **Seam 1, the scripts**: setup is verified through its npm scripts. `check`, `test`, `build` and `gen:api` pass on a clean tree. `check` is shown to fail on one deliberately introduced error of each kind (oxlint, stylelint, Prettier, TypeScript); those violations are not committed. CI runs exactly these scripts.
- **Seam 2, the rendered route with MSW**: the main seam for every later feature. Setup proves it with one browser sample test that renders the placeholder home route through `renderRoute` and asserts on visible content, plus one MSW handler typed against the schema, to show both work together. Nothing below this seam (hooks, query client, router internals) is tested directly, now or later.
- **Seam 3, the two smaller levels**: one unit sample test in the Node project for a trivial pure function in a `domain` folder; one Playwright sample test that loads the home page from the running dev server.
- **Not tested on their own**: the API client, the proxy and the generated types. Type drift is caught at compile time by the typed MSW handlers and the client: a handler that returns a field with the wrong type, or leaves out a required field, fails type checking; the proxy is checked once by hand against the running backend (a protected endpoint answering 401 through the proxy).
- **Prior art**: none in this repo yet; the sample tests become the prior art. Conceptually, the unit tests mirror the developer's earlier Jest tests of slices and selectors, and the route-level tests mirror the backend's black-box API tests: real requests in, observable results out.

## Out of Scope

- Any **User**-facing feature: register, login, session handling, **Job Applications**, **Notes** (each gets its own spec).
- The auth middleware itself (only the hook point for it is in scope).
- Visual design, design tokens' values, the font and shared UI primitives (the design spec).
- End-to-end tests in CI, publishing a backend image, and any deployment or hosting.
- Backend changes, apart from the OpenAPI documentation fix this spec depends on (made in the backend repo; see Further Notes).

## Further Notes

- Relevant decisions: ADR 0001 (feature folders, no global store), ADR 0003 (same-origin API, no CORS). ADR 0002 (session tokens) matters to the auth spec, not here.
- The backend must be running locally only for `gen:api`, the manual proxy check and `test:e2e`; everything else works without it. It listens on port 8081; Swagger UI is at `http://localhost:8081/swagger-ui.html`.
- The backend prerequisite `jobtracker/.scratch/response-schema-required/issues/01-response-fields-required.md` (response fields required, `salary` nullable) is done, so `gen:api` can run for real.
- The repo is developed without committing until the developer decides to; the CI workflow is written and validated locally, then runs once the repo is pushed.
