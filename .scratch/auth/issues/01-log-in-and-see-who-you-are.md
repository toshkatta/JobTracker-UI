# 01: Log in and see who you're signed in as

**What to build:** A **User** with an existing account opens the login page, enters their email and password, and lands on the protected home page with "Signed in as <email>" in the header. Anyone who isn't logged in and opens a protected page is sent to the login page. The access token is held only in memory and attached to every protected request by middleware on the shared API client; features never handle tokens. Reloading the page still logs the **User** out at this stage (ticket 02 fixes that). Screens are built from the design's tokens and shared building blocks: the login page is a centred card with the app mark, and the header shows the app name, the signed-in email and the theme toggle. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** None within auth (needs project setup and design done)

**Status:** ready-for-agent

- [ ] Public login route: a centred card with the app mark, a heading with a one-line subtitle saying what JobTracker is, an email field with a mail icon and the design's password field with its show/hide toggle, labelled and fully keyboard usable, and the theme toggle in the page's top-right corner
- [ ] Client validation (required fields, email format) blocks submission with field messages
- [ ] Wrong credentials (401) show one form-level message that doesn't say which field was wrong
- [ ] Network failures and 5xx show a general form-level message
- [ ] The login submit is the design's shared `Button`, loading while the request is in flight
- [ ] On success the access token is held in memory only, and the **User** goes to the home page
- [ ] Middleware on the shared client adds the Bearer header to every request except those to `/api/auth/**`, which the backend makes public and where it ignores the header
- [ ] Features read the session through one hook exposing status (`loading` | `authenticated` | `anonymous`), login, and the current **User**
- [ ] A protected layout route redirects anonymous visitors to login, and renders a header with the app name, the signed-in email (from the current-user query) and the theme toggle above its child routes
- [ ] The home placeholder moves under the protected layout
- [ ] Route-level browser tests (MSW) cover: successful login lands on home with the email in the header; the login request carries no `Authorization` header; 401 message; client validation; general error; anonymous visit to home redirects to login
- [ ] Playwright e2e: create a **User** through the API in test setup, log in through the UI, see their email in the header
