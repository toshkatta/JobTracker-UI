# 06: One session across tabs

**What to build:** A **User** works in several tabs at once and is never logged out because two tabs refreshed the session at the same moment. Every refresh, whether at start-up or after a 401, runs under one browser-wide Web Lock. A tab that gets a new access token shares it with the other tabs over a `BroadcastChannel`, and a tab that was waiting for the lock uses that token instead of refreshing again. Logging out in one tab logs out every tab, and logging in in one tab logs in every tab waiting on the login page. See the parent spec, `.scratch/auth/spec.md` and ADR 0002.

**Blocked by:** 03 (Log out), 05 (Silent renewal when the access token expires)

**Status:** done

- [x] Every refresh runs inside one Web Lock with a fixed name
- [x] After acquiring the lock, a tab that already received a usable token while waiting uses it and doesn't refresh
- [x] A tab that obtains a new token broadcasts it; other tabs adopt it
- [x] Logout is broadcast; every other tab ends its session, goes to login with the page it was on as the return path, and shows the info toast "You were logged out in another tab."
- [x] An expired session is not broadcast: each tab finds out on its own next request
- [x] A tab on the login page that receives a token from another tab is logged in and goes to its return path, or home
- [x] Route-level browser tests (MSW) where the test plays the other tab: while the test holds the lock, this tab doesn't refresh; after the test broadcasts a token and releases the lock, this tab's request succeeds with that token and no refresh is sent; a broadcast logout ends this tab's session and shows the toast; a token broadcast to a tab on the login page takes it to its return path

## Comments

**Expiry isn't broadcast.** The spec's "Ending a session" said every ended session is broadcast; the **User** chose to broadcast only an explicit logout. When one tab's refresh is refused, the other tabs find out on their own next request and go to login with their own return path and the "session expired" toast, so no tab leaves its page before the **User** looks at it. Overnight their access tokens have expired too, so that happens the moment they talk to the server. The spec now says so.

**Logging in in one tab logs in the others.** Added here at the **User**'s request: a tab sent to login (by expiry or a logout elsewhere) shouldn't need its own login once the **User** logs in in another tab, since the session is shared. A logged-out tab adopts any token another tab shares and returns to the page its login search names. A tab still starting up adopts a shared token without navigating, since its own start-up settles the route.

**Browser test files run one at a time.** Vitest ran them side by side in pages of one origin, which share Web Locks and BroadcastChannels exactly as the app's tabs do: each file's app took the others' refresh lock and adopted their tokens. `vitest.config.ts` sets `fileParallelism: false` for the browser project; the full `npm test` went from about 20 to about 31 seconds.

**Logout runs under the same Web Lock.** Found in review: a logout while another tab's refresh was in flight let that refresh finish afterwards and share a token, which logged every tab back in (and a tab still starting up ignored the logout). The lock now guards logout too, so a refresh elsewhere finishes, and shares its token, before the logout reaches the server.
