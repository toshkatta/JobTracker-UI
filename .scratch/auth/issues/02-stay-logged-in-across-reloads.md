# 02: Stay logged in across reloads

**What to build:** A logged-in **User** reloads the page, or opens the app fresh, and stays logged in on the page they asked for. On start the app renews the session once through the browser refresh endpoint, using the httpOnly cookie the backend set at login, and shows nothing protected until that check settles. A logged-in **User** who opens the login page is sent to the home page. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 01 (Log in and see who you're signed in as)

**Status:** done

- [x] Before any protected route renders, the app attempts one refresh; the session status is `loading` until it settles
- [x] A successful start-up refresh means logged in; a failed one means logged out, with no error shown
- [x] No protected content renders, even briefly, before the session settles; the shared spinner appears only if the refresh takes longer than about 300 ms
- [x] A logged-in **User** opening the login page is redirected to home
- [x] Route-level browser tests (MSW) cover: start with a valid session lands on the requested protected page; start without one redirects to login; nothing protected is visible while the refresh is pending; the spinner shows for a slow refresh; logged-in visit to login redirects home
- [x] Playwright e2e (against `localhost`, since the refresh cookie is `Secure`): log in, reload, still logged in with the email in the header

## Comments

Handoff from ticket 01:

- The login test `sends login requests without an Authorization header, even while logged in` (`src/routes/login.test.tsx`) opens `/login` while logged in and logs in a second time, because that was the only `/api/auth/**` request it could send with a token in memory. Once a logged-in **User** opening login is redirected home, that test can't work: check the start-up `POST /api/auth/web/refresh` instead, sent after a login, for the missing `Authorization` header.
- Route tests can only reach a protected page by logging in through the form (`logInThroughForm` in `src/test/logIn.ts`). With the start-up refresh, a test can start on a protected URL with a refresh handler that answers a token instead.
- `npm run screenshot -- <path> --login` logs in, then moves to the page inside the app, because a full page load drops the in-memory session. Once a reload keeps the **User** logged in, it can load the page directly.

Handoff from ticket 02:

- Login and the protected area now sit under a pathless `_session` layout route (`src/routes/_session.tsx`), which waits for the start-up refresh and owns the delayed spinner. Register (07) belongs under it too, beside `login.tsx`, so its logged-in redirect sees a settled session.
- The start-up refresh lives in `src/features/auth/api/startUpSession.ts`. Tickets 05 and 06 should move its request into the single refresh mechanism (Web Lock, shared in-flight promise), so the start-up refresh can't race a refresh in another tab.
- MSW refuses the start-up refresh by default (`src/test/worker.ts`); a test that needs a logged-in **User** adds `answersRefresh` and starts on the protected URL.
