# 03: Log out

**What to build:** A logged-in **User** presses the logout button in the header. Their session ends on the server and in the app: the refresh cookie is revoked and cleared, the in-memory token and all cached data are discarded so nothing of theirs survives, and they land on the login page. The back button can't bring a protected page back. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 01 (Log in and see who you're signed in as)

**Status:** done

- [x] A logout button in the protected layout's header (the shared `Button`, loading while the request is in flight), keyboard reachable with a clear accessible name; no toast after logging out
- [x] When the logout request fails (no answer, or not 204), the **User** stays logged in on the page and sees the error toast "Couldn't log out. Try again.": the refresh cookie survived, so a reload would log them back in
- [x] The Sonner toaster at the app root and the shared `notify` module (`success`, `info`, `error`) following `docs/ui-behaviour.md`, "Notifications and loading": top centre with space above, at most 3, close button and swipe, success and info about 5 seconds (paused on hover or focus), errors until dismissed, fade with reduced motion; styled with the design's toast tones (tinted background and border, tone icon, single line) (moved from ticket 05)
- [x] Logout calls the browser logout endpoint, clears the in-memory token, and clears the TanStack Query cache
- [x] After logout the **User** is on the plain login page (no return path)
- [x] Navigating back to a protected URL after logout redirects to login
- [x] Route-level browser tests (MSW) cover: logout calls the endpoint and lands on login; the header email is gone; a protected route afterwards redirects to login; previously cached data is not shown to the next login
- [x] Playwright e2e: log in, log out, a protected URL redirects to login

## Comments

Handoff from ticket 01: the current-user query (`userQueries.current()`) has `staleTime: Infinity`, because a **User** can't change their email during a session. Nothing refetches it, so clearing the TanStack Query cache on logout is what keeps the previous **User**'s email from showing to the next one. The test "previously cached data is not shown to the next login" should log in as a second **User** and check that the header shows that **User**'s email.

Review of the first implementation: logging out locally when the request failed left the refresh cookie alive, so the next page load logged the **User** back in. The **User** chose to keep the session and show an error toast, and to build the toaster here rather than wait for ticket 05.

Follow-up: the toast's close button is Sonner's own button, not the shared `Button`, so it has no tooltip, although the design gives every icon-only button its label as one. Giving it one means replacing Sonner's close button with a shared `Button` in the toast; not done here.
