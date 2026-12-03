# 02: Stay logged in across reloads

**What to build:** A logged-in **User** reloads the page, or opens the app fresh, and stays logged in on the page they asked for. On start the app renews the session once through the browser refresh endpoint, using the httpOnly cookie the backend set at login, and shows nothing protected until that check settles. A logged-in **User** who opens the login page is sent to the home page. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 01 (Log in and see who you're signed in as)

**Status:** ready-for-agent

- [ ] Before any protected route renders, the app attempts one refresh; the session status is `loading` until it settles
- [ ] A successful start-up refresh means logged in; a failed one means logged out, with no error shown
- [ ] No protected content renders, even briefly, before the session settles; the shared spinner appears only if the refresh takes longer than about 300 ms
- [ ] A logged-in **User** opening the login page is redirected to home
- [ ] Route-level browser tests (MSW) cover: start with a valid session lands on the requested protected page; start without one redirects to login; nothing protected is visible while the refresh is pending; the spinner shows for a slow refresh; logged-in visit to login redirects home
- [ ] Route-level browser tests assert the start-up refresh request carries no `Authorization` header
- [ ] Playwright e2e (against `localhost`, since the refresh cookie is `Secure`): log in, reload, still logged in with the email in the header
