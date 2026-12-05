# 08: Spinner while the signed-in User loads on a page load

**What to build:** A logged-in **User** who reloads or opens a protected page sees the shared spinner, not a blank page, while the app fetches who they are. Today the start-up refresh settles, `_session`'s spinner goes away, and the protected layout then waits for `GET /api/users/me` with nothing on screen, for as long as that request takes. After logging in, the login page must still stay on screen, its button busy, until the **User** is known, as ticket 01 built it. See the parent spec, `.scratch/auth/spec.md` ("App start"), and `docs/ui-behaviour.md`, "Loading".

**Blocked by:** 02 (Stay logged in across reloads)

**Status:** ready-for-agent

- [ ] On a page load, a protected page waiting for the signed-in **User** shows the shared page spinner once the wait passes about 300 ms, with nothing from the page (header included) before then
- [ ] After a login, the login page stays visible and busy until the **User** is known, with no spinner page in between (the existing test `stays on login, busy, until the signed-in User is known` keeps passing)
- [ ] Route-level browser tests (MSW): start with a valid session and a slow `/api/users/me` shows the spinner, then the page with the email in the header
- [ ] Checked with `npm run screenshot -- / --login --hold /api/users/me` in both themes

## Comments

Found in the ticket 02 retro with the new `--hold` screenshot option. A `pendingComponent` on `_protected` alone won't do: TanStack Router shows it for any slow `_protected` loader, so it would also replace the login page after a login. The two cases differ only in where the navigation started: a page load or the login form.
