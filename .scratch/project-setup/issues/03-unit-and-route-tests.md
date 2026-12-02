# 03: Unit and route tests run headless, locally and in CI

**What to build:** A developer runs `npm test` and both test levels run headless and exit: a Node unit project for pure `domain` functions, and a browser project that renders real routes in Chromium. A shared `renderRoute` helper mounts the real route tree at a given URL with a fresh query cache (no retries) and memory history, and is the seam every later route test uses. One sample test per project shows the pattern to copy. The same command runs as a `test` job in CI. See the parent spec, `.scratch/project-setup/spec.md`.

**Blocked by:** 01 (The app runs, builds and is built in CI)

**Status:** ready-for-agent

- [ ] Vitest configured with a `unit` project (Node) and a `browser` project (browser mode, Playwright Chromium provider, `vitest-browser-react`)
- [ ] A shared `renderRoute` helper renders the real route tree at a URL with an isolated QueryClient and router per test
- [ ] Sample unit test of a trivial pure function in a feature's `domain` folder
- [ ] Sample browser test renders the placeholder home route through `renderRoute` and asserts on visible content using accessible queries
- [ ] Scripts: `test` (unit + browser, single headless run), `test:unit`, `test:browser`
- [ ] CI gains a `test` job that installs Playwright Chromium before running `npm test`
- [ ] README documents the test scripts and levels; `CLAUDE.md` says to run `npm test` before finishing work
