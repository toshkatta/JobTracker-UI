# Auth

Status: ready-for-agent

## Problem Statement

Every **Job Application** and **Note** belongs to one **User**, and the API rejects every request that doesn't carry a valid access token. Nothing in the front end can show or create data until a person can create an account, log in, and stay logged in. Staying logged in is the hard part: access tokens expire after 15 minutes, each **Refresh Token** can be used only once, and **Token Reuse** (presenting a used **Refresh Token**, including losing a race to use it) revokes the whole **Token Family**. A naive client that refreshes from two places at once, or from two browser tabs at once, logs the **User** out. A client that keeps the refresh token where JavaScript can read it exposes it to theft by any injected script.

## Solution

A **User** can register, log in, and log out, and while logged in they see who they are signed in as. Their session survives page reloads and works across any number of tabs without ever logging them out unexpectedly. Every route except login and register requires a logged-in **User**; visiting one while logged out sends them to log in and then back to where they were going. Behind the scenes the access token lives only in memory and the refresh token lives only in an httpOnly cookie set by the backend's browser auth endpoints (ADR 0002), so no script on the page can read it.

## User Stories

1. As a visitor, I want to register with my email and a password, so that I can start tracking my **Job Applications**.
2. As a visitor, I want to confirm my password when registering, so that a typo doesn't lock me out of my new account.
3. As a visitor, I want to be told on the email field when an account with that email already exists, so that I know to log in instead.
4. As a visitor, I want every rule the backend enforces checked before sending, in plain words next to the field, and anything the backend still rejects shown next to the field it belongs to, so that I know exactly what to fix.
5. As a visitor, I want invalid input (empty fields, malformed email, a password shorter than 8 or longer than 72 characters, mismatched confirmation) caught before anything is sent, with "at least 8 characters" shown as a hint under the password field, so that I get feedback immediately.
6. As a visitor, I want to be logged in automatically after registering, so that I don't have to type my credentials twice.
7. As a visitor, I want to go from the register page to the login page and back, so that I can pick the right one.
8. As a **User**, I want to log in with my email and password, so that I can reach my **Job Applications**.
9. As a **User**, I want one clear message when my email or password is wrong, without being told which one, so that my account details stay private.
10. As a **User**, I want to be returned to the page I originally asked for after logging in, so that a bookmarked or shared link still takes me where I meant to go.
11. As a **User**, I want login to send me to the home page when I didn't ask for any page, so that I always land somewhere useful.
12. As a **User**, I want a crafted login link never to send me to another website after logging in, so that I can't be redirected somewhere malicious.
13. As a **User**, I want to be sent straight to the home page if I open the login or register page while already logged in, so that I don't see forms I don't need.
14. As a **User**, I want to stay logged in when I reload the page, so that a refresh doesn't cost me my session.
15. As a **User**, I want to stay logged in when I open the app in a new tab, so that I can work in several tabs at once.
16. As a **User**, I want my session never to end just because several requests or several tabs needed a new access token at the same moment, so that I'm never logged out for no reason.
17. As a **User**, I want an expired access token refreshed silently and my request retried, so that I never notice tokens expiring.
18. As a **User**, I want to be sent to log in, with my current page remembered, when my session genuinely can't be refreshed, so that I can pick up where I left off.
19. As a **User**, I want to see nothing from a protected page, not even briefly, until my session is confirmed, so that the screen never flickers between logged-out and logged-in states.
20. As a **User**, I want to see which email I'm signed in as in the header of every protected page, so that I know which account I'm using.
21. As a **User**, I want a logout button in that header, so that I can end my session on a shared computer.
22. As a **User**, I want logging out to end my session on the server too, so that my refresh token can't be used again.
23. As a **User**, I want to land on the login page after logging out, and be unable to reach protected pages with the back button, so that the next person can't see my data.
24. As a **User**, I want my refresh token to be unreadable by any script on the page, so that an injected script can't steal my session.
25. As a **User**, I want to be sent to every protected page's login when logged out, so that I always know I need to log in rather than seeing a broken page.
26. As a **User** using a keyboard, I want every auth form and the header fully usable without a mouse, with visible focus, so that I can log in however I use my computer.
27. As a **User** of a screen reader, I want every field labelled and every error announced, so that I can register and log in without seeing the screen.
28. As a **User** on a phone, I want the auth pages and header to fit my screen, so that I can log in anywhere.
29. As a **User**, I want submit buttons disabled and showing progress while a request is in flight, so that I don't submit twice.
30. As a **User**, I want a general message when the server is unreachable or fails unexpectedly, so that I know the problem isn't my input.
31. As a **User**, I want to be told "Your session expired. Log in again." when I'm sent to log in because my session couldn't be refreshed, so that the redirect isn't a mystery.
32. As a **User**, I want to be told "You were logged out in another tab." when that happens, so that I know why I'm suddenly on the login page.
33. As a **User**, I want a loading indicator while the app checks my session at start-up, if that takes more than a moment, so that a slow start doesn't look like a blank, broken page.
34. As the developer, I want every protected API call to get its access token and its retry-after-refresh from one place, so that features never handle tokens themselves.
35. As the developer, I want features to read the session through one hook exposing whether the **User** is loading, logged in or logged out, so that UI can react to it without knowing about tokens.
36. As the developer, I want the protected area to be one layout route, so that adding a protected page is just adding a route under it.
37. As a visitor or **User**, I want to show the password I'm typing, so that I can check it before submitting.

## Implementation Decisions

- **Session handling (ADR 0002)**: the access token and its expiry are held only in memory, in an auth session module inside the auth feature. The refresh token is never seen by the front end; the backend sets and reads it as an httpOnly cookie on its browser auth endpoints.
- **Single refresh across requests and tabs**: required, not an optimisation: losing a refresh race is **Token Reuse**, which revokes the **Token Family** and logs every tab out. Every refresh, from any cause, and every logout runs inside one Web Lock with a fixed name, so only one runs at a time across all tabs: a refresh that finished after a logout would share a token that logs every tab back in. Concurrent callers in the same tab share one in-flight refresh. A tab that obtains a new access token announces it on a `BroadcastChannel`; other tabs adopt it. A tab that acquires the lock first checks whether a usable token arrived while it waited, and only refreshes if not. A tab that is logged out adopts a shared token too, and returns from the login page to its return path, so logging in in one tab logs in every tab waiting on the login page.
- **Auth middleware**: registered on the shared API client from project setup. It adds the Bearer header to every request except those to `/api/auth/**`. The backend ignores the header on its public routes, so the token goes only to the routes that read it. On a 401 from a protected endpoint it refreshes once (through the single-refresh mechanism) and retries the original request once; if the refresh is refused, the session ends. A refresh that gets no answer ends nothing: it may never have reached the backend, so the refresh cookie may still be good. The original request fails as unanswered, like any request that gets no answer, and the next 401 tries again. A 401 from a protected endpoint is problem+json titled "Authentication failed", with a `WWW-Authenticate` header; the middleware detects it from `response.status`, as every client error check does.
- **Ending a session**: clears the in-memory token, clears the TanStack Query cache so no previous **User**'s data survives, broadcasts the logout to other tabs (an explicit logout only: when a refresh is refused, each other tab finds out on its own next request), and navigates to login with the current location as the return path (except after an explicit logout, which goes to plain login). This is a forced navigation, so it skips the unsaved-changes guard. A refused refresh shows the info toast "Your session expired. Log in again."; a logout received from another tab shows "You were logged out in another tab."; an explicit logout shows no toast. A logout request that fails (no answer, or not 204) ends nothing: the refresh cookie survived, so the **User** stays logged in and sees the error toast "Couldn't log out. Try again."
- **App start**: before any protected route renders, the app attempts one refresh. Until it settles, the session status is loading and protected routes render nothing route-specific except the shared delayed spinner (visible only after about 300 ms). Success means logged in; failure means logged out (not an error, no toast).
- **Session interface for features**: a React context and hook expose status (`loading` | `authenticated` | `anonymous`), login, logout, and the current **User** (from the current-user query). Features never touch tokens.
- **Current User**: fetched with TanStack Query from the current-user endpoint once authenticated; shown in the header as the signed-in email.
- **Routes**: public routes for login and register; a protected layout route that requires an authenticated session, redirects anonymous visitors to login with a return path, and renders the header (app name on the left; signed-in email, theme toggle and logout button on the right, as in the design spec) above its child routes. The home route moves under the protected layout and keeps its placeholder content until the job applications spec replaces it.
- **Return path**: carried as a typed, Zod-validated login search param. It is left out when the requested page is the home page with no query string, so a logged-out visit to `/` goes to a plain `/login`; a filtered view such as `/?status=interview` keeps it. Only same-origin relative paths are accepted; anything else falls back to the home page.
- **Forms**: React Hook Form with Zod schemas. Client validation mirrors every backend rule, in the app's own wording. Both password inputs (and register's confirmation) are the design's password field, with its show/hide toggle; the email input has a mail icon. Login: both fields required. Register: email required, valid format, at most 255 characters; password 8 to 72 characters, with an "at least 8 characters" hint under the field; confirmation must match. The backend trims and lowercases emails, so the header shows the lowercased address and an address that differs only in case counts as already registered.
- **Server errors on forms**: client validation should mean the backend rarely rejects a form; when it does, its text is shown as-is (its messages are raw defaults such as "size must be between 8 and 72", with no rule code to translate). A pure function maps the backend's problem+json `errors[]` to field errors: the same field can appear more than once (a blank password fails two rules), and the first message per field is shown; fields it doesn't know become a form-level message. A 400 with no `errors` at all (malformed JSON, an unconvertible value, a bad id or sort parameter) becomes a form-level message. Login's 401 shows one form-level "email or password is incorrect" message. Register's 409 shows an "account already exists" message on the email field. Network failures and 5xx show a general form-level message.
- **Register flow**: on success, log in with the same credentials through the browser login endpoint, then go to the return path or home.
- **API contract used**: `POST /api/auth/register` (201 with `{ id, email }`; 409 when the email is taken), `POST /api/auth/web/login` (body: `email`, `password`; response `{ accessToken, tokenType: "Bearer", expiresIn }`, with `expiresIn` in seconds, 900; sets the cookie), `POST /api/auth/web/refresh` (no body; cookie in; same response; rotates the cookie), `POST /api/auth/web/logout` (no body; always 204; clears the cookie), `GET /api/users/me` (`{ id, email }`). The mobile auth endpoints (`/api/auth/login`, `/refresh`, `/logout`, with the refresh token in the body) appear in the generated types but are never used. Access tokens stay valid for up to 15 minutes after logout because they are stateless; dropping the token from memory and broadcasting the logout is the client's side of ending it.
- **Shared feedback UI**: the app-wide rules in `docs/ui-behaviour.md`, "Notifications and loading". The shared `Button` with its `isLoading` prop and the shared spinner come from the design spec. Auth builds the Sonner toaster at the app root with the shared `notify` module (`success`, `info`, `error`; top centre, offset from the top edge; styled with the design's toast tones; ticket 03), because it is the first feature to need it. Later features reuse it.
- **Styling**: built styled from the start with the design's tokens and shared building blocks (`.scratch/design/spec.md`). Login and register are a centred card on the page background: the app mark, a heading with a one-line subtitle saying what JobTracker is (a logged-out visitor to `/` lands here, and there is no public landing page), the form and the link to the other page, with the theme toggle in the page's top-right corner. There is no "Keep me logged in" and no "Forgot password?": the backend has neither (see Out of Scope).

## Testing Decisions

- **What makes a good test**: it drives the app the way a **User** does, through rendered routes, and asserts only on what they see, the URL, and which requests reach the network. It never inspects the session module, the middleware or the context directly, so those can be restructured freely.
- **Route-level browser tests with MSW (the main seam, from project setup)**: cover registration (success with auto-login, 409, backend field errors, password length, confirmation mismatch), login (success, return path honoured, unsafe return path ignored, 401 message, client validation), already-logged-in redirect away from login and register, anonymous redirect to login and back, reload with a valid session landing on the requested page, no protected content before the session settles, header email and logout, and logout clearing the session. The login request is asserted to carry no `Authorization` header.
- **Token refresh through the same seam**: MSW answers an expired token the way the backend does, with a problem+json 401 titled "Authentication failed" and a `WWW-Authenticate` header. An expired access token produces exactly one refresh and one retry, including when several protected requests fail at once (asserted by counting requests MSW receives); a failed refresh sends the **User** to login with the return path.
- **Multi-tab behaviour through the same seam**: the test plays the other tab. Holding the same Web Lock simulates a refresh running elsewhere, and the tab must wait rather than refresh; posting a token on the same `BroadcastChannel` simulates another tab sharing it, and the tab must use it without refreshing; posting a logout must end this tab's session and show the "logged out in another tab" toast; posting a token to a tab on the login page must take it to its return path.
- **Feedback through the same seam**: submit and logout buttons are disabled and busy while their request is in flight; the start-up spinner appears only when the refresh takes longer than its delay; a refused refresh lands on login with the "session expired" toast.
- **Unit tests (Node project)**: the pure auth `domain` functions: mapping problem+json errors to field and form errors (including a field that appears twice, and a 400 with no `errors`), and validating the return path (relative paths accepted; absolute URLs, protocol-relative URLs and other schemes rejected).
- **End-to-end (Playwright, local only)**: the only place the real httpOnly cookie is exercised. The cookie is `Secure`, so the tests run against `localhost` (see project setup). Register a fresh **User** → land logged in with their email in the header → reload and stay logged in → log out → a protected URL redirects to login. A second test logs in with that account.
- **Prior art**: the sample route, unit and e2e tests from project setup.

## Out of Scope

- A profile page, changing the password or email, deleting an account.
- Password reset, email verification, "remember me", social or third-party login.
- Any backend change; the endpoints above are delivered by the backend's own work.
- Proactive refresh on a timer before expiry (refresh happens at app start and on 401 only).
- **Job Application** and **Note** pages.
- A public landing page. Every route except login and register is protected, so a logged-out visitor to `/` goes to login.

## Further Notes

- Depends on the project-setup spec (client, proxy, test seams) and the design spec (tokens, themes, `Button`, spinner, fields, theme toggle).
- Relevant decisions: ADR 0001 (feature folders), ADR 0002 (session tokens, single refresh across tabs), ADR 0003 (same-origin `/api`, which lets the cookie be `SameSite=Strict`).
