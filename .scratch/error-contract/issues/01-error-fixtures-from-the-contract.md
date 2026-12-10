# 01: Error fixtures match the backend's documented error bodies

**What to build:** The backend's OpenAPI document now gives each error response its own `<Response>Problem` schema, with literal `status` and `title`, and a literal `detail` where the text never changes (backend ticket `.scratch/error-contract/issues/01-exact-error-bodies-in-the-docs.md` in `jobtracker`, merged as PR #14). Regenerate `src/shared/api/schema.d.ts` from it so the MSW fakes are type-checked against those exact bodies, and fix the fakes that don't match. The app still reads only `response.status` at runtime, so nothing a **User** sees changes; this only stops fixtures drifting from what the backend really sends.

Checked on 2026-12-05 by generating against the running backend into a scratch file:

- `Problem` keeps required `title: string`, `status: number`, `detail: string`. Each `<X>Problem` is `Problem & { overlay }`, and the overlay's optional literals intersect to required literals, so a wrong or missing title, or a wrong fixed detail, fails type checking.
- `/api/auth/web/refresh` answers 401 with `InvalidRefreshCookieProblem`; `InvalidRefreshTokenProblem` belongs to the body-token refresh route.
- The only other changes in the regenerated file are `NotFound` split into `JobApplicationNotFound` / `NoteNotFound` and reworded response descriptions. Nothing in `src` refers to either by name.
- `REFRESH_REFUSAL` is a plain `const`, so its `title` widens to `string` and `response(401).json(REFRESH_REFUSAL)` stops type checking.
- The refused-login fake in `src/routes/_session/login.test.tsx` uses an invented body (`'Invalid credentials'` / `'Email or password is incorrect'`). The backend sends `'Authentication failed'` / `'Invalid email or password'`.

## Decisions

_Decided 2026-12-05 in a grilling session with the user._

1. **Typed against, not generated from.** Types can't produce runtime values. Bodies written inline in `response(4xx).json({...})` rely on openapi-msw's typing. A body kept in a constant is written `{...} satisfies components['schemas']['<X>Problem']`, which keeps its literals and names the exact schema (`as const` would only fail where the constant is used).
2. **Example-only details are hand-written in the backend's real format**, using the fixture's own data (`` `Job application ${id} not found` ``), never a placeholder. No codegen of runtime examples: nothing reads `detail`, and the examples' fixed ids wouldn't match a fixture's data.
3. **`AUTHENTICATION_FAILED_TITLE` goes.** The literal type now enforces `'Authentication failed'` at every use.
4. **The refused login becomes a shared `refusesLogin` handler** in `src/test/logIn.ts`, beside `acceptsLogin` and `refusesRefresh`. The header-recording refresh handler in `login.test.tsx` stays inline, reusing `REFRESH_REFUSAL`.
5. **No speculative fixtures.** No 400/404/409/406/415 bodies and no `problems.ts` module here; the feature ticket whose test first needs one writes it, following decisions 1 and 2.
6. **CODING_STANDARDS records the rule; no glossary change, no ADR.**

**Blocked by:** None (can start immediately)

**Status:** done

- [x] `src/shared/api/schema.d.ts` is regenerated with `npm run gen:api` against the running backend and carries the ten `<X>Problem` schemas
- [x] `src/test/logIn.ts`: `AUTHENTICATION_FAILED_TITLE` is gone; `REFRESH_REFUSAL` is `{ title: 'Authentication failed', status: 401, detail: 'Invalid refresh token' }` and `satisfies components['schemas']['InvalidRefreshCookieProblem']`; `answersCurrentUser`'s 401 is written inline with literals, detail "Missing, invalid or expired access token"
- [x] `src/test/logIn.ts` exports `refusesLogin`, answering `POST /api/auth/web/login` with 401 problem+json "Authentication failed" / "Invalid email or password"
- [x] The credentials-refused test in `login.test.tsx` uses `refusesLogin`; no test file builds its own copy of a backend error body that a shared handler or constant already holds
- [x] `CODING_STANDARDS.md`, Tests, the MSW bullet adds: error bodies carry the backend's exact `title`, and its `detail` where the schema fixes it; elsewhere the detail follows the format of the schema's example; a body kept in a constant `satisfies` its `<X>Problem` schema
- [x] Proved the check catches drift: with one fixed literal changed on purpose (say `REFRESH_REFUSAL`'s detail), `npm run check` fails; reverted, and the result noted under Comments
- [x] `npm run check` and `npm test` pass. No screen changes, so no screenshot check

## Comments

**2026-12-10, implementation.** Regenerating against the running backend gave the ten `<X>Problem` schemas and the other changes listed above; the base `Problem` schema also had its `@example` lines replaced by field descriptions. Removing `AUTHENTICATION_FAILED_TITLE` conflicted with the "No magic values" rule, so that rule now leaves fixture titles to the schema's literals. Before the fixtures were fixed, `npm run typecheck` failed on exactly the three predicted spots: `REFRESH_REFUSAL` at its two uses and the invented refused-login body. Drift proof: with `REFRESH_REFUSAL`'s detail changed to `'Invalid refresh cookie'`, type checking failed at the constant itself (`src/test/logIn.ts:16`, through `satisfies`) and at both uses; reverted, it passes again.
