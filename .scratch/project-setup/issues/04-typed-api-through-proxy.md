# 04: The app talks to the real API through the proxy, typed and faked in tests

**What to build:** With the backend running locally, the developer opens the placeholder home page and sees that the API answered, through the Vite dev server's same-origin `/api` proxy (ADR 0003). The call goes through the shared, fully typed API client, whose types are generated from the backend's OpenAPI document by `npm run gen:api` and committed, so the repo still builds and tests without the backend. Browser tests fake the API at the network level with MSW handlers typed from the same schema, and the sample route test now covers the home page's call. See the parent spec, `.scratch/project-setup/spec.md`.

**Blocked by:** 03 (Unit and route tests run headless, locally and in CI)

**Status:** ready-for-agent

- [ ] `npm run gen:api` generates the schema from `OPENAPI_URL` (default: the local backend's OpenAPI document); the output is committed and excluded from lint and formatting
- [ ] One shared `openapi-fetch` client with no base URL (the schema's paths already start with `/api`), exposing middleware registration for the auth work, plus an `openapi-react-query` instance
- [ ] The Vite dev server proxies `/api` to `API_PROXY_TARGET` (default: the local backend)
- [ ] `.env.example` documents `OPENAPI_URL` and `API_PROXY_TARGET`; `.env` is gitignored
- [ ] The placeholder home page makes one unauthenticated API call with TanStack Query and shows whether the API answered; with the backend running it shows the 401 response
- [ ] MSW runs in the browser test project with handlers typed from the schema, reset between tests
- [ ] The sample browser test renders the home route with an MSW handler and asserts the visible API result
- [ ] Changing a response field in a handler to a wrong type fails type checking
- [ ] `npm run check`, `npm test` and `npm run build` pass without the backend running
- [ ] README documents `gen:api`, the proxy and the environment variables
