# 04: A menu drawer on narrow screens

**What to build:** Below 768px, the header's email, theme toggle and Log out move into a menu drawer that slides in from the right over the darkened, blurred backdrop, where the email shows in full. See the spec, `.scratch/app-shell/spec.md`.

**Blocked by:** 03 (A header that stays on top and leads home), job-applications/04 (Delete a job application, which introduces the shared modal)

**Status:** done

## Acceptance criteria

- [x] Below 768px the header shows the app name and an icon-only `Menu` button named "Open menu" (with its tooltip) in place of the email, the theme toggle and Log out; at 768px and wider it is unchanged
- [x] A shared `Drawer` in `shared/ui`, on the shared dialog and backdrop from `job-applications/04`: slides in from the right and out again in plain CSS, a plain fade with `prefers-reduced-motion`
- [x] The drawer holds, from the top: a muted "Signed in as" label over the full email (wrapping when long), the theme toggle as a full-width row with icon and label ("Dark theme" / "Light theme"), and "Log out" as a full-width row; a close button "Close menu" sits in its top corner
- [x] Focus moves to the close button on open and returns to "Open menu" on close; the page behind can't scroll, be clicked or take focus; Escape, the close button and a click on the backdrop close it; it isn't in the URL
- [x] The theme toggle keeps the drawer open; widening the window to 768px or more closes it
- [x] Log out keeps the drawer open with the button loading; success lands on login; failure closes the drawer, then shows "Couldn't log out. Try again."
- [x] `docs/ui-behaviour.md`, "Modals", names the drawer's difference (a backdrop click closes it) and why; the design spec adds the 768px breakpoint as the header's own and the drawer to its building blocks
- [x] Both themes checked with `npm run screenshot -- <path> --login --width 375`, closed and open (`--click "button:Open menu"`)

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

## Comments

On 2026-12-23, before any code, the ticket was compared with the written rules and the **User** was asked six questions, each with a recommendation. They answered "yes" to going with all six:

1. **The theme toggle's row against the design spec's "Toggle"** ("an icon-only button … named for what it does"). The ticket wins inside the drawer, and the design spec names the exception. The header, login and register pages keep the icon-only toggle.
2. **The failed logout's toast against `docs/ui-behaviour.md`, "Notifications"** ("While a modal is open, everything that happens is reported inside the modal"). The ticket wins, and the doc names the exception: the message is the same at every width.
3. **Closing the drawer while the logout is unanswered.** Escape, the close button and a click on the backdrop do nothing until the answer comes, as in a confirmation. Widening the window still closes it, and the header's "Log out" then shows the spinner.
4. **Going back or forward with the drawer open.** Any page change closes it: the header, and so the drawer, stays mounted between pages.
5. **Focus after widening closed it.** "Open menu" is hidden by then, so focus goes to the "JobTracker" home link, the header's first control.
6. **The look of the two rows.** Ghost buttons with a 16px icon and the label aligned to the left, with no colour on either icon.

**Two rare cases found by the code review**, neither covered by the ticket or the spec. Asked whether to accept or fix them, the **User** answered "I accept both":

- The window widens past 768px while "Discard changes?" is open over the drawer. After "Keep editing", focus is on nothing instead of the home link (run in a throwaway test).
- Another **User** logs in in another tab while this one shows the list's default view with the drawer open. The drawer stays open with the new email, and the toast saying who logged in waits until it closes (run in a throwaway test).
