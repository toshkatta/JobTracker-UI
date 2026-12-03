# 03: Log out

**What to build:** A logged-in **User** presses the logout button in the header. Their session ends on the server and in the app: the refresh cookie is revoked and cleared, the in-memory token and all cached data are discarded so nothing of theirs survives, and they land on the login page. The back button can't bring a protected page back. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 01 (Log in and see who you're signed in as)

**Status:** ready-for-agent

- [ ] A logout button in the protected layout's header (the shared `Button`, loading while the request is in flight), keyboard reachable with a clear accessible name; no toast after logging out
- [ ] Logout calls the browser logout endpoint without an `Authorization` header (otherwise an expired token gets a 401 and the **Token Family** isn't revoked), clears the in-memory token, and clears the TanStack Query cache
- [ ] After logout the **User** is on the plain login page (no return path)
- [ ] Navigating back to a protected URL after logout redirects to login
- [ ] Route-level browser tests (MSW) cover: logout calls the endpoint with no `Authorization` header and lands on login; the header email is gone; a protected route afterwards redirects to login; previously cached data is not shown to the next login
- [ ] Playwright e2e: log in, log out, a protected URL redirects to login
