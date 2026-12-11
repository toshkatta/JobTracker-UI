# 06: One session across tabs

**What to build:** A **User** works in several tabs at once and is never logged out because two tabs refreshed the session at the same moment. Every refresh, whether at start-up or after a 401, runs under one browser-wide Web Lock. A tab that gets a new access token shares it with the other tabs over a `BroadcastChannel`, and a tab that was waiting for the lock uses that token instead of refreshing again. Logging out in one tab logs out every tab, and logging in in one tab logs in every tab waiting on the login page. One **User** is logged in per browser: when a different **User** logs in in another tab, every tab starts again at home as them. See the parent spec, `.scratch/auth/spec.md` and ADR 0002.

**Blocked by:** 03 (Log out), 05 (Silent renewal when the access token expires)

**Status:** done

- [x] Every refresh runs inside one Web Lock with a fixed name
- [x] After acquiring the lock, a tab that already received a usable token while waiting uses it and doesn't refresh
- [x] A tab that obtains a new token broadcasts it; other tabs adopt it
- [x] Logout is broadcast; every other tab ends its session, goes to login with the page it was on as the return path, and shows the info toast "You were logged out in another tab."
- [x] An expired session is not broadcast: each tab finds out on its own next request
- [x] A tab on the login page that receives a token from another tab is logged in and goes to its return path, or home
- [x] A token shared after a login says so, apart from one shared after a refresh. A tab that receives a login token, while logged out or logged in, asks `GET /api/users/me` whose session it is: the same **User** returns to the page they were on (a logged-in tab stays where it is); a different **User** goes home with the query cache cleared and the info toast "You logged in as <email> in another tab."; when that request gets no answer or a 5xx, the tab goes home without a toast
- [x] Route-level browser tests (MSW) where the test plays the other tab: while the test holds the lock, this tab doesn't refresh; after the test broadcasts a token and releases the lock, this tab's request succeeds with that token and no refresh is sent; a broadcast logout ends this tab's session and shows the toast; a token broadcast to a tab on the login page takes it to its return path

## Comments

**Expiry isn't broadcast.** The spec's "Ending a session" said every ended session is broadcast; the **User** chose to broadcast only an explicit logout. When one tab's refresh is refused, the other tabs find out on their own next request and go to login with their own return path and the "session expired" toast, so no tab leaves its page before the **User** looks at it. Overnight their access tokens have expired too, so that happens the moment they talk to the server. The spec now says so.

**Logging in in one tab logs in the others.** Added here at the **User**'s request: a tab sent to login (by expiry or a logout elsewhere) shouldn't need its own login once the **User** logs in in another tab, since the session is shared. A logged-out tab adopts any token another tab shares and returns to the page its login search names. A tab still starting up adopts a shared token without navigating, since its own start-up settles the route.

**A channel message and the lock are not ordered.** The tab that refreshed posts its token and then releases the lock, but nothing makes the token reach a waiting tab before the lock does. Under load the waiting tab can take the lock first and refresh again. That is harmless: the lock let the first refresh store its rotated cookie before releasing, so the second presents a valid cookie, not a spent one. The test helper that plays the other tab waits until its message has reached the app before going on, so the tests don't depend on that ordering. (This first showed up as flaky tests when files ran in parallel, and was briefly blamed on test files sharing the lock; they don't, since each Vitest session has its own browser context.)

**Logout runs under the same Web Lock.** Found in review: a logout while another tab's refresh was in flight let that refresh finish afterwards and share a token, which logged every tab back in (and a tab still starting up ignored the logout). The lock now guards logout too, so a refresh elsewhere finishes, and shares its token, before the logout reaches the server.

**One User per browser.** Added at the **User**'s request, after asking what the industry does when several tabs log in as different **Users**. Cookies belong to the whole browser profile, so a cookie-based app holds one session for every tab; apps that aren't built for several accounts at once (as Google's account chooser is) make the other tabs follow the change, as GitHub's "You signed in with another tab or window" does. Here a login in another tab hands every tab its token, and each checks whose it is against the **User** it last had (kept in memory past a logout, as an id only). A different **User**, or one the tab never knew, lands on home with nothing of the previous **User**'s; the same **User** goes back to their page. When the check gets no answer or a 5xx, the **User** chose going home without a toast: the tab can't confirm whose session it is, so it never returns to a page that may belong to someone else, and home shows its usual error if the server is still down.
