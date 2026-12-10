# 07: Register

**What to build:** A visitor creates an account with their email and a password typed twice, and lands logged in, on the page they originally asked for or the home page. If the email is already taken they're told so on the email field; any validation error from the backend appears next to the field it belongs to. The login and register pages link to each other. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 01 (Log in and see who you're signed in as), 04 (Return to the requested page after login)

**Status:** ready-for-agent

- [ ] Public register route in the same centred card as login: email (mail icon), password and password confirmation (both the design's password field with its show/hide toggle), labelled and fully keyboard usable; a logged-in **User** is redirected home
- [ ] Client validation mirrors the backend in the app's own wording: email required, valid format, at most 255 characters; password 8 to 72 characters with an "at least 8 characters" hint under the field; confirmation must match
- [ ] A 409 shows an "account already exists" message on the email field
- [ ] A pure function in the auth domain maps problem+json `errors[]` to field errors (first message per field, since a field can appear more than once), unknown fields to a form-level message, and a 400 with no `errors` to a form-level message; backend messages are shown as-is; backend 400s are shown through it
- [ ] Network failures and 5xx show a general form-level message; the submit is the shared `Button`, loading while in flight
- [ ] On 201 the app logs in with the same credentials and goes to the return path or home
- [ ] The login and register pages link to each other, keeping the return path
- [ ] Unit tests cover the error-mapping function, including a repeated field and a 400 without `errors`
- [ ] Route-level browser tests (MSW) cover: success with automatic login; 409 on the email field; backend field errors on their fields; a too-short password caught without a request; confirmation mismatch; return path honoured
- [ ] Playwright e2e: register a fresh **User**, see their email in the header, reload and stay logged in, log out, a protected URL redirects to login

## Comments

The return path already exists (ticket 04), in `features/auth/domain/returnPath.ts`: `loginSearchSchema` validates the `returnPath` search param (reuse it for register's search), and `LoginForm` goes to `returnPath ?? HOME_PATH` with `navigate({ href })`. Without `to`, that call type-checks only with `useNavigate({ from: … })`. Share that logic between the two forms rather than copying it.
