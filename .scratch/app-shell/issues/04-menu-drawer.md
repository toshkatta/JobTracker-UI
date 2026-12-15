# 04: A menu drawer on narrow screens

**What to build:** Below 768px, the header's email, theme toggle and Log out move into a menu drawer that slides in from the right over the darkened, blurred backdrop, where the email shows in full. See the spec, `.scratch/app-shell/spec.md`.

**Blocked by:** 03 (A header that stays on top and leads home), job-applications/04 (Delete a job application, which introduces the shared modal)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Below 768px the header shows the app name and an icon-only `Menu` button named "Open menu" (with its tooltip) in place of the email, the theme toggle and Log out; at 768px and wider it is unchanged
- [ ] A shared `Drawer` in `shared/ui`, on the shared dialog and backdrop from `job-applications/04`: slides in from the right and out again in plain CSS, a plain fade with `prefers-reduced-motion`
- [ ] The drawer holds, from the top: a muted "Signed in as" label over the full email (wrapping when long), the theme toggle as a full-width row with icon and label ("Dark theme" / "Light theme"), and "Log out" as a full-width row; a close button "Close menu" sits in its top corner
- [ ] Focus moves to the close button on open and returns to "Open menu" on close; the page behind can't scroll, be clicked or take focus; Escape, the close button and a click on the backdrop close it; it isn't in the URL
- [ ] The theme toggle keeps the drawer open; widening the window to 768px or more closes it
- [ ] Log out keeps the drawer open with the button loading; success lands on login; failure closes the drawer, then shows "Couldn't log out. Try again."
- [ ] `docs/ui-behaviour.md`, "Modals", names the drawer's two differences (a backdrop click closes it; it isn't in the URL) and why; the design spec adds the 768px breakpoint as the header's own and the drawer to its building blocks
- [ ] Both themes checked with `npm run screenshot -- <path> --login --width 375`, closed and open (`--click "button:Open menu"`)

## Failure outcomes

- Log out fails (any status, or no answer): the drawer closes, then the "Couldn't log out. Try again." toast shows, as the header's button does today. The **User** stays logged in on the same page.

## Required tests

Route-level browser tests (MSW) at a phone width (`page.viewport` from `vitest/browser`), each rendering a protected page:

- "Open menu" opens the drawer with the full long email, the theme toggle and Log out; the header shows none of them
- Focus lands on "Close menu" and returns to "Open menu" after Escape, after the close button, and after a click on the backdrop
- The theme toggle switches the theme and the drawer stays open
- Log out shows the button loading, then lands on login
- A failed logout closes the drawer and then shows its toast
- Widening the window to 768px closes an open drawer and shows the email, the theme toggle and Log out in the header
- At 768px the header shows no "Open menu" button
