# 01: A screen for errors nothing else handles

**What to build:** When rendering or loading a route throws an error that no route handles, the **User** sees the app's own error screen, built from the shared building blocks, in place of TanStack Router's built-in fallback. Today a thrown error reaches the router's global catch boundary, which shows its unstyled default ("Something went wrong!" with a "Show Error" button that reveals the raw error) and warns in the console that no route caught it. This screen is the last resort. The spec rules still apply: load failures stay inline with a retry (`docs/ui-behaviour.md`, "Notifications"), and a 404 still redirects (job-applications spec, "Not found").

How TanStack Router picks the fallback (checked in `@tanstack/react-router`'s `Match.js`): each route match uses its own `errorComponent`, else the router's `defaultErrorComponent`. A route with neither gets no boundary, so its error goes up to the nearest ancestor that has one, and failing that to the global boundary.

**Blocked by:** None (can start immediately)

**Status:** needs-triage

## Open questions

1. **Where the boundary sits.**
   - **`errorComponent` on the root route** (`src/routes/__root.tsx`): one boundary for everything, which replaces the whole page, header included. It lives in the route tree, so the app's router (`src/app/router.ts`) and the test router (`src/test/renderRoute.tsx`) both get it without either changing.
   - **`defaultErrorComponent` on the router**: every route gets its own boundary, so an error in a page keeps the protected header (email, theme toggle, logout) around it. Both `createRouter` calls would then need the option, so they would first need one shared router factory so they can't drift.
   - Recommendation: the root route. It's the smallest change, and nothing in the specs needs the header to survive an error.
2. **What the screen says and offers.** Recommendation: the login page's `CardPage` with the theme toggle in the corner; the heading "Something went wrong"; a line saying the page couldn't be shown; and a primary "Reload the page" button. No error details in production. In development, the error message under it as a quiet hint, so a developer doesn't need the console.
3. **Unknown URLs.** No spec defines a not-found page either, though the design spec says a production build's `/style-guide` "falls through to the not-found handling". It is the same kind of fallback (`notFoundComponent` on the root route), so it may belong in this ticket or one beside it.

## Acceptance criteria (once the questions are settled)

- [ ] An error thrown while rendering or loading a route shows the app's error screen, in both themes, not the router's built-in fallback; the console no longer warns that no route caught it
- [ ] "Reload the page" reloads, and comes back logged in if the session is still valid (the start-up refresh, ticket `auth/02`)
- [ ] Route-level browser test (MSW): with a valid session, `GET /api/users/me` answering 500 makes the protected layout's loader throw, and the error screen shows with its heading and the reload button
- [ ] Screens checked in both themes with `npm run screenshot`
