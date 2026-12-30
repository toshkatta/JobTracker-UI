# 15: The email goes along from register to login

**What to build:** A visitor sent from register to login finds their email filled in and only has to type the password.

**Blocked by:** 14 (Login and register help after a mistake)

**Status:** done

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

- [x] As decided. The email is the one that was sent, as the form trims it
- [x] A link in an error looks like one in running text, in both themes, and can be reached with Tab
- [x] The email in the history entry is read as unknown data: anything but text is ignored
- [x] Changing the email on register removes the error with its link, as today
- [x] Back from login leads to register as today
- [x] Once somebody has logged in, no login page shows the email any more, not after logging out nor with Back: a successful login takes it out of its history entry, which stays in the browser's history
- [x] Both specs say so
- [x] Route-level browser tests (MSW): a taken email, the link, then login has the email, the focus and the return path; the same after an account created without a login; the URL never has the email; after a login with a carried email and a logout, going back to that entry shows an empty field

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. No request changes.

**Compared with the written rules before coding (2026-12-30):** no conflicts beyond the two specs named above.

- `.scratch/auth/spec.md`: stories 3, 7, 10, 23 and 26 to 28, "Single refresh across requests and tabs", "Ending a session", "Return path", "Forms", "Server errors on forms", "Register flow" and "Testing Decisions".
- `.scratch/design/spec.md`: "Focus and states", "Text field", "Password field", "Auth pages", "Room for a finger" and "Style guide page".
- `docs/ui-behaviour.md`: "Forms".
- ADR 0002: it covers the tokens, which stay where they are.
- `CODING_STANDARDS.md`: all of it.
- The other ADRs were left out after reading their titles: feature folders, the same-origin API and Base UI.

**Choices Claude made while implementing (2026-12-30), not the User's:**

- A history entry can only be changed while it is on screen, so the email is taken out before login is left by a login here, a login in another tab, or "Create an account".
- Other ways of leaving login can't be caught, such as Back, the address bar or another site. So the email is also taken out whenever the visitor comes back to that login page; only a reload keeps it. The cost: Back to register and then Forward, or another site and then Back, shows an empty email even when nobody has logged in.
- When a session ends before the page after login has opened, the login page stays on screen. Its email field is emptied then, if it still holds the email it was brought.
- Pressing "Create an account" with Ctrl, which opens it in a new tab, takes the email out of the history entry too: the field keeps it, but a reload then doesn't.
- Tried on a bare page in Chrome: a tab restored with the last session counts as coming back, not as a reload, so the email goes.
- Not tried: a tab Chrome dropped from memory while somebody logged in and out in another one, and then loaded again. If Chrome reports that as a reload, the email shows.
- The link in the error may break over two lines, as it does at 1280px, like any link in running text.
