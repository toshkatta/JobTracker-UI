# 05: End-to-end tests run against the real backend, locally only

**What to build:** With the backend running, the developer runs `npm run test:e2e` and Playwright drives a real browser against the Vite dev server, which proxies to the real API. One sample test loads the home page and sees that the real API answered. E2E tests never run in CI. See the parent spec, `.scratch/project-setup/spec.md`.

**Blocked by:** 04 (The app talks to the real API through the proxy, typed and faked in tests)

**Status:** ready-for-agent

- [ ] Playwright configured in its own folder, starting or reusing the Vite dev server, with a `localhost` `baseURL` (the backend's `Secure` refresh cookie is dropped on any other plain-HTTP host)
- [ ] Sample e2e test loads the home page and asserts the real API's answer is shown
- [ ] `test:e2e` script; e2e tests are excluded from `npm test` and from CI
- [ ] README states that e2e tests need the backend running locally and how to run them
