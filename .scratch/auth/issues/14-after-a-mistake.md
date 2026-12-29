# 14: Login and register help after a mistake

**What to build:** A corrected password loses its error at once, a refused login leaves the **User** ready to retype the password, and a shown password isn't changed by the phone's keyboard.

**Blocked by:** `design/12` (Toasts in the app's font, and focus that survives a loading button), which decides where the focus goes when loading ends

**Status:** ready-for-agent

## Today

Tried in the running app, with faked answers (2026-12-30):

- With two different passwords submitted, correcting the first one leaves "The passwords don't match." under the second until the next submit.
- After "The email or password is incorrect." the focus is on no element when the button was pressed, and the next Tab goes to "Create an account".
- A shown password is an ordinary text field, without the attributes that keep a keyboard from capitalising or correcting it. What a real phone does with it wasn't tried.
- A password that is too short has "At least 8 characters." and "Use at least 8 characters." under it.
- At 1280px the line under the heading leaves "place." alone on a second line.
- The card is centred, so an error above the fields moves the whole card: up by 41px at 350px.

## Decisions

- After a refused login (the 401) the password field has the focus with its text selected, however the form was sent, unless the **User** moved the focus after sending. The error stays. After any other failure `design/12` decides.
- The hint about the length goes only while "Use at least 8 characters." shows.
- The card's top is where the card without any error would be centred, also after the window is resized; the fields below an error still move down.

## Written rules this changes

- `.scratch/design/spec.md`, "Auth pages": "a centred card", which now grows downward from there. "Password field": what a shown one tells the keyboard.
- `.scratch/auth/spec.md`, story 5 and "Forms": the hint about the length always shows.

## Acceptance criteria

- [ ] Once the second password has been checked, changing either one checks both again. Before that, typing shows no error
- [ ] The rest as decided, in both themes, at 1280px and 350px
- [ ] A refused login that arrives after the **User** has moved to another field doesn't take the focus from it
- [ ] A shown password isn't capitalised, corrected or checked for spelling, on both pages
- [ ] The line under the heading is balanced over its two lines
- [ ] The card never starts above the window or under the theme toggle, with every error showing at 350×740
- [ ] Both specs say so
- [ ] Route-level browser tests (MSW): a mismatch corrected in the first field; a refused login by click, then typing replaces the password; the hint and its error never show together

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. No request changes.
