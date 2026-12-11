# 06: One session across tabs

**What to build:** A **User** works in several tabs at once and is never logged out because two tabs refreshed the session at the same moment. Every refresh, whether at start-up or after a 401, runs under one browser-wide Web Lock. A tab that gets a new access token shares it with the other tabs over a `BroadcastChannel`, and a tab that was waiting for the lock uses that token instead of refreshing again. Logging out in one tab logs out every tab. See the parent spec, `.scratch/auth/spec.md` and ADR 0002.

**Blocked by:** 03 (Log out), 05 (Silent renewal when the access token expires)

**Status:** ready-for-agent

- [ ] Every refresh runs inside one Web Lock with a fixed name
- [ ] After acquiring the lock, a tab that already received a usable token while waiting uses it and doesn't refresh
- [ ] A tab that obtains a new token broadcasts it; other tabs adopt it
- [ ] Logout is broadcast; every other tab ends its session, goes to login, and shows the info toast "You were logged out in another tab."
- [ ] Route-level browser tests (MSW) where the test plays the other tab: while the test holds the lock, this tab doesn't refresh; after the test broadcasts a token and releases the lock, this tab's request succeeds with that token and no refresh is sent; a broadcast logout ends this tab's session and shows the toast
