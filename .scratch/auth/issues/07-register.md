# 07: Register

**What to build:** A visitor creates an account with their email and a password typed twice, and lands logged in, on the page they originally asked for or the home page. If the email is already taken they're told so on the email field; any validation error from the backend appears next to the field it belongs to. The login and register pages link to each other. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 01 (Log in and see who you're signed in as), 04 (Return to the requested page after login)
**Requires API:** `POST /api/auth/register`, `POST /api/auth/web/login`

**Status:** ready-for-agent

- [ ] Public register route with email, password and password confirmation, labelled and fully keyboard usable; a logged-in **User** is redirected home
- [ ] Client validation: required fields, email format, confirmation must match
- [ ] A 409 shows an "account already exists" message on the email field
- [ ] A pure function in the auth domain maps problem+json `errors[]` to field errors, and unknown fields to a form-level message; backend 400s are shown through it
- [ ] Network failures and 5xx show a general form-level message; the submit button is disabled while in flight
- [ ] On 201 the app logs in with the same credentials and goes to the return path or home
- [ ] The login and register pages link to each other, keeping the return path
- [ ] Unit tests cover the error-mapping function
- [ ] Route-level browser tests (MSW) cover: success with automatic login; 409 on the email field; backend field errors on their fields; confirmation mismatch; return path honoured
- [ ] Playwright e2e: register a fresh **User**, see their email in the header, reload and stay logged in, log out, a protected URL redirects to login
