# 05: Silent renewal when the access token expires

**What to build:** A **User** keeps working past the 15-minute access-token lifetime and never notices: when a protected request is rejected with 401, the app renews the session once and retries the request once. When several requests are rejected at the same moment, they all wait for one shared renewal, so the single-use refresh token is never spent twice. If renewal fails, the session ends and the **User** is sent to log in, with the page they were on as the return path. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 02 (Stay logged in across reloads), 04 (Return to the requested page after login)

**Status:** done

- [x] On a 401 from a protected endpoint the middleware refreshes once and retries the original request once; the 401 is detected from `response.status`, like every client error check
- [x] Concurrent 401s in the same tab share one in-flight refresh
- [x] A retried request that fails again is not retried a second time
- [x] A failed refresh ends the session (token and cache cleared) and redirects to login with the current location as the return path, skipping the unsaved-changes guard, and shows the info toast "Your session expired. Log in again."
- [x] A refresh that gets no answer keeps the session: the original request fails as unanswered, with no redirect and no toast
- [x] Route-level browser tests (MSW, counting requests received; 401s faked like the backend's: problem+json titled "Authentication failed" with a `WWW-Authenticate` header) cover: one 401 → exactly one refresh and one retry, and the page shows the data; three simultaneous 401s → exactly one refresh and three retries; failed refresh → login with the return path and the "session expired" toast

## Comments

The Sonner toaster and the shared `notify` module moved to ticket 03 (Log out), which needed the error toast first: a failed logout keeps the session and says so. This ticket uses `notify.info` for the "session expired" toast.

The return path already exists (ticket 04), in `features/auth/domain/returnPath.ts`: `loginSearchFor(location.href)` builds the login search for the page the **User** was on, as the protected layout's redirect does. Use it for this redirect too.

The home placeholder's API check is gone. It sent its own `GET /api/users/me`, under a different query key than the layout's current-**User** query, only to print the email the header already shows; with it gone, the home page sends one protected request. The `api-status` feature, left holding only the placeholder page, is renamed `home`.

No page sends several protected requests at once yet, so the test for three simultaneous 401s sends them itself, through the shared `apiClient` and so through the real middleware, with the home page rendered and logged in. This bends the rule that tests drive the app only through rendered routes (`CODING_STANDARDS.md`, "Tests"), for this test alone: the **User** chose covering the shared renewal now over leaving it untested until a page sends parallel requests. Once one does (a job-applications page refetching on window focus, say), the test can move to that page.

A refresh that gets no answer at all keeps the **User** logged in. The spec said only that a failed refresh ends the session, while a logout with no answer explicitly ends nothing. The **User** chose the same rule here: the refresh may never have reached the backend, so the cookie may still be good, and a short network blip (common when a laptop wakes, just when the token has expired) shouldn't cost a login. The original request fails as unanswered, as any request with no answer does, and the next 401 tries again. If the backend did spend the cookie and only its answer was lost, the next refresh is **Token Reuse** and the session ends then, with the "session expired" toast. The spec's auth middleware decision now says so.
