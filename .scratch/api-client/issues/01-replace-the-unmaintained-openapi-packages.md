# 01: Replace the unmaintained OpenAPI packages

**What to build:** The app stops depending on `openapi-typescript`, `openapi-fetch` and `openapi-react-query`, which no longer get updates or security fixes. The API client, and the fakes in the browser tests, stay type-checked against the backend's OpenAPI document. Nothing a **User** sees changes.

Not urgent: everything works today. Pick it up when the app is developed further, when one of the packages breaks, or when a security problem is found in `openapi-fetch`, the only one of the three whose code matters at runtime.

**Blocked by:** None

**Status:** needs-triage

## Findings

Checked on 2026-12-31.

**The packages.** The author of `openapi-typescript` announced on 2026-09-19 that it gets no more updates, security fixes included ([issue 2874](https://github.com/openapi-ts/openapi-typescript/issues/2874)). npm marks it deprecated, and the repo, which also holds `openapi-fetch`, is archived. `openapi-fetch` and `openapi-react-query` aren't marked deprecated on npm. `openapi-msw` comes from another author's repo, but it is typed from the `paths` that `openapi-typescript` generates.

**TypeScript.** `openapi-typescript` 7.13.0 crashes on start with TypeScript 7.0.2, so `tools/gen-api` pins TypeScript 5.9.3 and Dependabot ignores major TypeScript updates (#194). Both can go with the package.

**Where the app uses them:**

- `openapi-react-query`: nowhere. `src/shared/api/client.ts` exports `apiQuery`, and nothing imports it.
- `openapi-fetch`: `apiClient` is called in 14 places, all in the features' `api` folders, and once in a test (`sessionExpiry.test.tsx`). `authMiddleware.ts` uses its middleware to add the access token and to retry after a refresh, and relies on `onResponse` getting the same `Request` that `onRequest` returned.
- `openapi-msw`: `src/test/http.ts`, which 50 files import: 40 tests and 10 helpers in `src/test/`.
- The generated `schema.d.ts`: 28 files import its `components` types, 7 in the app and 21 for tests. `schema.test.ts` checks that problem titles and statuses stay literal types.

**Alternatives.** Orval and Hey API were each run once against the backend's document in a scratch folder:

| Package                       | Downloads a week | With TypeScript 7.0.2     | Generates                                                  |
| ----------------------------- | ---------------- | ------------------------- | ---------------------------------------------------------- |
| Orval 8.57.0                  | 4.4 million      | works                     | types, fetch functions, TanStack Query hooks, MSW handlers |
| Hey API (`openapi-ts`) 0.99.0 | 6.5 million      | crashes; works with 5.9.3 | types, a client, functions, TanStack Query options         |
| Kubb (`@kubb/core`) 5.45.6    | 0.6 million      | not tried                 | not tried                                                  |

Check these again before choosing: Hey API has an open issue for TypeScript 7 support ([4235](https://github.com/hey-api/hey-api/issues/4235)).

## Open questions

1. **Which replacement?** Orval is the first candidate, because it runs on TypeScript 7. Another way is to generate only the types and write a small typed `fetch` client for the 14 calls, which has not been tried. Hey API would keep the TypeScript 5 pin for now, against the second criterion below.
2. **How do the fakes stay typed?** Today a fake with the wrong path, status or body fails type checking (`docs/testing.md`). In Orval's output, a handler's `overrideResponse` is typed as the success body. Whether error bodies can be checked too has not been tried. `error-contract/01` decided that fixtures are typed against the schema, not generated from it, so Orval's generated handlers would go against that. Does `openapi-msw` stay?
3. **Should `openapi-react-query` go first, on its own?** It is unused, so removing it needs no replacement.

## Written rules this touches

- `CODING_STANDARDS.md`, "API and data": reads are `queryOptions` factories and each change has one hook. Generated TanStack Query hooks would go against it, so generate functions and types only, or change the rule.
- `CODING_STANDARDS.md`, "Libraries": names `openapi-fetch` and `openapi-react-query` as wrapped.
- `docs/testing.md`: fakes are typed from the generated schema, and a body kept in a constant `satisfies components['schemas'][…]`.
- `.scratch/project-setup/spec.md`, "API contract": prescribes all three packages.
- `docs/agents/issue-tracker.md`, "Failure outcomes": reads a request's statuses from `schema.d.ts`.

## Acceptance criteria

To be completed once the questions are answered.

- [ ] None of the three packages is in `package.json`, `tools/gen-api` or `.oxlintrc.json`
- [ ] The TypeScript 5 pin and the Dependabot rule for `typescript` are gone
- [ ] A fake whose path, status or body doesn't match the API fails type checking, shown by changing one of each on purpose
- [ ] Regenerating from the running backend, and checking whether the committed output is behind it, each still take one command
- [ ] The existing browser tests pass with the same assertions, those for a refresh, an expired session and several tabs included
- [ ] The documents under "Written rules this touches", `README.md` and `docs/development.md` describe the new setup
