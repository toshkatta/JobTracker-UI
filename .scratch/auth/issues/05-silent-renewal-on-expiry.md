# 05: Silent renewal when the access token expires

**What to build:** A **User** keeps working past the 15-minute access-token lifetime and never notices: when a protected request is rejected with 401, the app renews the session once and retries the request once. When several requests are rejected at the same moment, they all wait for one shared renewal, so the single-use refresh token is never spent twice. If renewal fails, the session ends and the **User** is sent to log in, with the page they were on as the return path. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 02 (Stay logged in across reloads), 04 (Return to the requested page after login)

**Status:** ready-for-agent

- [ ] On a 401 from a protected endpoint the middleware refreshes once and retries the original request once; the 401 is detected from `response.status`, like every client error check
- [ ] Concurrent 401s in the same tab share one in-flight refresh
- [ ] A retried request that fails again is not retried a second time
- [ ] The Sonner toaster at the app root and the shared `notify` module (`success`, `info`, `error`) following `docs/ui-behaviour.md`, "Notifications and loading": top centre with space above, at most 3, close button and swipe, success and info about 5 seconds (paused on hover or focus), errors until dismissed, fade with reduced motion; styled with the design's toast tones (tinted background and border, tone icon, single line)
- [ ] A failed refresh ends the session (token and cache cleared) and redirects to login with the current location as the return path, skipping the unsaved-changes guard, and shows the info toast "Your session expired. Log in again."
- [ ] Route-level browser tests (MSW, counting requests received; 401s faked like the backend's: problem+json titled "Authentication failed" with a `WWW-Authenticate` header) cover: one 401 → exactly one refresh and one retry, and the page shows the data; three simultaneous 401s → exactly one refresh and three retries; failed refresh → login with the return path and the "session expired" toast
