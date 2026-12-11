# 10: Told how long to wait when login or register is rate-limited

**What to build:** The API now limits login and registration per client address: login and web login share 10 requests a minute, registration has 10 an hour, and a refused request gets `429` `problem+json` titled "Too Many Requests" with a `Retry-After` header in whole seconds. Today both forms treat a 429 like a 5xx and say "Something went wrong… Try again in a moment.", so a **User** who mistyped their password a few times keeps trying and keeps being refused without knowing why. Instead the form says how long to wait and keeps its submit button disabled until then. See the parent spec, `.scratch/auth/spec.md` ("Server errors on forms").

**Blocked by:** 07 (Register)

**Status:** done

- [x] A 429 on login or register shows the form-level message "Too many attempts. Try again in <wait>.", where `<wait>` comes from `Retry-After`: whole seconds under a minute ("42 seconds", "1 second"), otherwise minutes rounded up ("6 minutes", "1 minute"); the fields keep what was typed
- [x] While the wait runs, the submit button is disabled and the message counts down; when it ends the message goes and the button is enabled again
- [x] A 429 whose `Retry-After` is missing or not a whole number of seconds shows "Too many attempts. Try again later." and leaves the button enabled
- [x] The wait is held by the form only: leaving the page or reloading drops it, and the next refused request shows it again
- [x] Register's automatic login refused with a 429 behaves as any failed automatic login already does (ticket 07): login page, return path kept, "Your account was created. Log in to continue."
- [x] A pure function in the auth domain turns a `Retry-After` value into the wait, covered by unit tests: seconds, the minute boundary (59, 60, 61), rounding up, missing and malformed values
- [x] The MSW 429 fake carries the backend's exact title and detail and `satisfies` its `<X>Problem` schema, as `CODING_STANDARDS.md` requires
- [x] Route-level browser tests (MSW) on login and register: a 429 shows the message with its wait and disables the button; with fake timers, the countdown ends and the button is enabled again; a 429 without `Retry-After` shows "Try again later" with the button enabled; register's automatic login refused with a 429 lands on login with the toast
- [x] The spec's "Server errors on forms" decision covers the 429, and its "API contract used" lists the 429 on login and register
- [x] Checked with `npm run screenshot` on `/login` and `/register` in both themes, showing the countdown

## Comments

The `TooManyRequests` response (with `Retry-After` typed as a number) and its `TooManyRequestsProblem` schema are already in `src/shared/api/schema.d.ts`, regenerated in the planning pull request that added this ticket.

Decided with the **User** on 2026-12-11: show the wait from `Retry-After` and disable the button until it passes, rather than a message alone (pressing early only gets another 429) or a generic "try again later". Refresh and logout are never limited by the backend, so the session code needs no change.

Implementing, 2026-12-12: the route test for register's automatic login refused with a 429 passed before the change, because any automatic login that isn't a success already counted as failed (ticket 07); it stays as a guard on that behaviour. A `Retry-After` of `0` counts as no usable wait: "Try again later." with the button enabled; confirmed with the **User** on 2026-12-12.

Decided with the **User** on 2026-12-12: the form-level message is a `role="alert"`, which a screen reader re-reads whenever its text changes, so the ticking wait sits in an `aria-live="off"` span. The message is read out once when it appears, and the current wait is still there to read on demand.
