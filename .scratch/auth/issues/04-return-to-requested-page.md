# 04: Return to the requested page after login

**What to build:** Someone who isn't logged in opens a protected URL, such as a bookmark, is sent to the login page, and after logging in lands on the page they originally asked for, with its query string intact. A crafted login link can never send them to another website: only same-origin relative paths are honoured, and anything else falls back to the home page. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 01 (Log in and see who you're signed in as)

**Status:** ready-for-agent

- [ ] The protected layout's redirect carries the requested location as a typed, Zod-validated login search param, except for the home page with no query string, which goes to a plain `/login`
- [ ] Successful login goes to the return path when present and safe, otherwise home
- [ ] A pure return-path check in the auth domain accepts same-origin relative paths and rejects absolute URLs, protocol-relative URLs, backslash tricks and other schemes
- [ ] Unit tests cover the return-path check's accepted and rejected cases
- [ ] Route-level browser tests (MSW) cover: an anonymous visit to a protected URL with a query string returns there after login; an anonymous visit to `/` goes to a plain `/login` and lands on home after login; an unsafe return path lands on home
