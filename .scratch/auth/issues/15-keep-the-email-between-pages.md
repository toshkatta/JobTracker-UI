# 15: The email goes along from register to login

**What to build:** A visitor sent from register to login finds their email filled in and only has to type the password.

**Blocked by:** 14 (Login and register help after a mistake)

**Status:** ready-for-agent

## Today

Tried in the running app, with faked answers (2026-12-30): "An account with this email already exists. Log in instead." is plain text, the link is at the card's bottom, and login opens empty. So does the login page after "Your account was created. Log in to continue."

## Decisions

- "Log in instead" in the error is a link to login.
- Login has the email filled in after that link and after an account was created without a login, with the focus in the password field.
- The links at the bottom of both cards take along nothing, as today.
- The email travels in the router's history state, never in the URL or in storage. The password is never taken along. A reload of the login page keeps the email.
- Every way to login still keeps the return path.

## Written rules this changes

- `.scratch/auth/spec.md`, "Register flow": what login opens with. `.scratch/design/spec.md`, "Text field": an error can hold a link.

## Acceptance criteria

- [ ] As decided. The email is the one that was sent, as the form trims it
- [ ] A link in an error looks like one in running text, in both themes, and can be reached with Tab
- [ ] The email in the history entry is read as unknown data: anything but text is ignored
- [ ] Changing the email on register removes the error with its link, as today
- [ ] Back from login leads to register as today
- [ ] Once somebody has logged in, no login page shows the email any more, not after logging out nor with Back: a successful login takes it out of its history entry, which stays in the browser's history
- [ ] Both specs say so
- [ ] Route-level browser tests (MSW): a taken email, the link, then login has the email, the focus and the return path; the same after an account created without a login; the URL never has the email; after a login with a carried email and a logout, going back to that entry shows an empty field

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. No request changes.
