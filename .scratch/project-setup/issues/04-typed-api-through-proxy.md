# 04: The app talks to the real API through the proxy, typed and faked in tests

**What to build:** With the backend running locally, the developer opens the placeholder home page and sees that the API answered, through the Vite dev server's same-origin `/api` proxy (ADR 0003). The call goes through the shared, fully typed API client, whose types are generated from the backend's OpenAPI document by `npm run gen:api` and committed, so the repo still builds and tests without the backend. Browser tests fake the API at the network level with MSW handlers typed from the same schema, and the sample route test now covers the home page's call. See the parent spec, `.scratch/project-setup/spec.md`.

**Blocked by:** 03 (Unit and route tests run headless, locally and in CI); backend `jobtracker/.scratch/response-schema-required/issues/01-response-fields-required.md` (response fields required, `salary` nullable) before the schema is generated and committed

**Status:** ready-for-agent

- [ ] `npm run gen:api` generates the schema from `OPENAPI_URL` (default `http://localhost:8081/docs`); the output is committed and excluded from lint and formatting
- [ ] The generated response types have required fields and `salary: number | null` (confirms the backend fix landed)
- [ ] One shared `openapi-fetch` client with no base URL (the schema's paths already start with `/api`), exposing middleware registration for the auth work, plus an `openapi-react-query` instance
- [ ] The Vite dev server proxies `/api` to `API_PROXY_TARGET` (default `http://localhost:8081`), without rewriting cookie paths or domains
- [ ] `.env.example` documents `OPENAPI_URL` and `API_PROXY_TARGET`; `.env` is gitignored
- [ ] The placeholder home page makes one unauthenticated API call (`GET /api/users/me`) with TanStack Query and shows whether the API answered; with the backend running it shows the 401 response
- [ ] Client convention: error handling branches on `response.status`, because the backend's 401 has an empty body and `openapi-fetch` then returns `error: undefined`
- [ ] MSW runs in the browser test project with handlers typed from the schema (success bodies under the `*/*` content key, errors under `application/problem+json`), reset between tests
- [ ] The sample browser test renders the home route with an MSW handler and asserts the visible API result
- [ ] Changing a response field in a handler to a wrong type, or removing a required one, fails type checking
- [ ] `npm run check`, `npm test` and `npm run build` pass without the backend running
- [ ] README documents `gen:api`, the proxy and the environment variables
