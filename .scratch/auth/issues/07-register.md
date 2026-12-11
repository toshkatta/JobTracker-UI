# 07: Register

**What to build:** A visitor creates an account with their email and a password typed twice, and lands logged in, on the page they originally asked for or the home page. If the email is already taken they're told so on the email field; any validation error from the backend appears next to the field it belongs to. The login and register pages link to each other. See the parent spec, `.scratch/auth/spec.md`.

**Blocked by:** 01 (Log in and see who you're signed in as), 04 (Return to the requested page after login)

**Status:** done

- [x] Public register route in the same centred card as login: email (mail icon), password and password confirmation (both the design's password field with its show/hide toggle), labelled and fully keyboard usable; a logged-in **User** is redirected home
- [x] Client validation mirrors the backend in the app's own wording: email required, valid format, at most 255 characters; password 8 to 72 characters with an "at least 8 characters" hint under the field; confirmation must match
- [x] A 409 shows an "account already exists" message on the email field
- [x] A pure function in the auth domain maps problem+json `errors[]` to field errors (first message per field, since a field can appear more than once), unknown fields to a form-level message (`<field> <message>`), and a 400 with no `errors` to a form-level message (the problem's `detail`); backend messages are shown as-is; backend 400s are shown through it
- [x] Network failures and 5xx show a general form-level message; the submit is the shared `Button`, loading while in flight
- [x] On 201 the app logs in with the same credentials and goes to the return path or home; if that login gets no answer or fails, the account exists, so the app goes to login (keeping the return path) with the info toast "Your account was created. Log in to continue."
- [x] The login and register pages link to each other, keeping the return path
- [x] Unit tests cover the error-mapping function, including a repeated field and a 400 without `errors`
- [x] Route-level browser tests (MSW) cover: success with automatic login; 409 on the email field; backend field errors on their fields; a too-short password caught without a request; confirmation mismatch; return path honoured
- [x] Playwright e2e: register a fresh **User**, see their email in the header, reload and stay logged in, log out, a protected URL redirects to login; a second test logs in with an account created through the register page

## Comments

The return path already exists (ticket 04), in `features/auth/domain/returnPath.ts`: `loginSearchSchema` validates the `returnPath` search param (reuse it for register's search), and `LoginForm` goes to `returnPath ?? HOME_PATH` with `navigate({ href })`. Without `to`, that call type-checks only with `useNavigate({ from: … })`. Share that logic between the two forms rather than copying it.

Decided with the **User** while implementing (2026-12-11): a 201 whose automatic login then fails (no answer, 5xx, or a refusal) goes to login, keeping the return path, with the info toast "Your account was created. Log in to continue.", because resubmitting register would only hit the 409. Form-level messages for an unpredicted 400 show the backend's text as-is: the `detail` when there is no `errors[]`, and `<field> <message>` for a field the form doesn't have.
