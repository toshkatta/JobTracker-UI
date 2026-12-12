# 01: A screen for errors nothing else handles

**What to build:** When rendering or loading a route throws an error that nothing else handles, the **User** sees the app's own error screen, built from the shared building blocks, instead of TanStack Router's built-in fallback. Today a thrown error reaches the router's global catch boundary. That shows its unstyled default ("Something went wrong!" with a "Show Error" button that reveals the raw error) and warns in the console that no route caught it. This screen is the last resort, and the spec rules still apply: load failures stay inline with a retry (`docs/ui-behaviour.md`, "Notifications"), and a 404 still redirects (job-applications spec, "Not found"). A layout that breaks keeps nothing, but a page that breaks inside a layout keeps the layout: the header (email, theme toggle, logout), and a footer if one is added later, stays mounted with its state, and the error screen shows where the page would be.

How TanStack Router picks the fallback (checked in `@tanstack/react-router`'s `Match.js`): each route match uses its own `errorComponent`, or else the router's `defaultErrorComponent`. A route with neither gets no boundary, so its error goes up to the nearest ancestor that has one, and if none does, to the global boundary. A boundary resets when its match changes, so navigating elsewhere (from the header, say) clears the error.

**Blocked by:** None (can start immediately)

**Status:** done

## Decisions

1. **Each route has its own boundary.** The router sets `defaultErrorComponent`, so the nearest route catches the error, and a layout above it stays mounted. This is why the boundary isn't on the root route, which would replace the whole page header and all.
2. **One router factory.** `createAppRouter({ queryClient, history? })` in `src/app/createAppRouter.ts` (its own module, so importing it never creates the app's browser-history router) creates the route tree, the context and `defaultErrorComponent`. The app's `src/app/router.ts` calls it, and so does `renderRoute` (with a memory history), so the two can't drift apart. The `Register` declaration points at its return type.
3. **The screen has two forms**, chosen by a React context that a layout sets around its `Outlet` (`ProtectedLayout` now, any future footer layout too):
   - **Full page** (no layout around it, such as when `_protected` can't load the **User**): `CardPage` with the theme toggle in the corner.
   - **Inside a layout**: the same card centred in the content area, without its own theme toggle, because the header has one.
4. **Content**: the heading "Something went wrong", the line "We couldn't show this page.", a primary "Reload the page" button, and a secondary "Go to the home page" link, shown only when the current path isn't `/`. On `/` the link would point to where the **User** already is, and the click would seem to do nothing. Reloading covers both a brief server failure (the start-up refresh, ticket `auth/02`, logs the **User** back in) and a rendering bug the home link escapes. Production builds show no error details. Development builds (`import.meta.env.DEV`) show the error message under the actions as a quiet hint, so a developer doesn't need the console.
5. **The protected layout's own load failure falls through to this screen.** The protected layout can't draw its header without the **User**, so it has no place to show an inline error state. This goes against the "load failures stay inline with a retry" rule in `docs/ui-behaviour.md`, "Notifications", and that rule now names this exception: here, the reload is the retry.
6. **One test makes a page throw with `vi.mock`.** The spec keeps load failures inside a page inline, so only a bug reaches the boundary inside the layout, and no MSW answer can cause a bug. One test file mocks `@/features/home/index.ts` so that `HomePage` throws. This goes against the `CODING_STANDARDS.md` rule under "Tests" that tests never reach into components, so that rule gets this named exception.
7. **Unknown URLs are not this screen's job.** The job-applications spec redirects them home with a toast (`job-applications/02`), so ticket `02` here was closed as a duplicate.

## Acceptance criteria

- [x] One router factory, used by both `src/app/router.ts` and `src/test/renderRoute.tsx`, sets `defaultErrorComponent`
- [x] An error thrown while rendering or loading a route shows the app's error screen instead of the router's built-in fallback, in both themes. The console no longer warns that no route caught it
- [x] A page that throws inside `ProtectedLayout` shows the error screen inside the layout. The header stays mounted with the **User**'s email, the theme toggle and logout, and the screen has no theme toggle of its own
- [x] "Reload the page" reloads, and the **User** comes back logged in if the session is still valid (the start-up refresh, ticket `auth/02`): checked by hand (see Comments)
- [ ] "Go to the home page" shows only when the current path isn't `/`, and leads there: hidden on `/` is tested; shown elsewhere is owned by `job-applications/02` (see Comments)
- [x] Development builds show the error message as a quiet hint, and production builds show no error details
- [x] Route-level browser test (MSW): with a valid session, `GET /api/users/me` answering 500 makes the protected layout's loader throw. The full-page form shows with its heading and the reload button, and no home link, because the path is `/`. This fails on today's code, which shows the router's default
- [x] Route-level browser test: with `HomePage` mocked to throw (decision 6), `/` shows the error screen inside the layout, with the email, theme toggle and logout still there, and logging out from it still works
- [x] `docs/ui-behaviour.md`, "Notifications": the load-failure rule names the protected-layout exception (decision 5)
- [x] `CODING_STANDARDS.md`, "Tests": the rule against reaching into components names the `vi.mock` exception for a page that must crash (decision 6)
- [x] Both forms checked in both themes with `npm run screenshot`: the full page with `--login --fail /api/users/me`, and the in-layout form with a temporary throw in `HomePage`, removed afterwards

## Comments

- **The home link shown on other paths has no test yet.** No page other than `/` can crash today. The **User** chose to leave this untested until one can: `job-applications/02` (the detail page) owns the test.
- **Reload has no test of its own.** A test that calls `window.location.reload()` would reload the test page itself. It was checked by hand against the dev server, with `HomePage` throwing: pressing "Reload the page" reloaded, sent one start-up refresh, and came back to `/` signed in.
- **The console still logs the caught error in development builds.** The "wasn't caught by any route" warning is gone. A development build still logs TanStack's "Error in route match: …" when a route's boundary catches an error, and React logs it too.
