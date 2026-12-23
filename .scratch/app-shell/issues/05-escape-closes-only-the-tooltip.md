# 05: Escape closes only the tooltip over an open modal

**What to build:** With a modal open and a tooltip showing because the pointer is over its button, Escape hides the tooltip and leaves the modal open; the next Escape asks the modal to close. This holds for everything built on the shared dialog: modals, confirmations, form modals and the menu drawer.

**Blocked by:** 04 (A menu drawer on narrow screens, which moved the dialog's Escape handling into `ModalDialog`)

**Status:** done

## Today's behaviour

Run on 2026-12-23 in the style guide's example modal and drawer:

- Focus inside the modal, the pointer over "Close", its tooltip showing: one Escape hides the tooltip and closes the modal. This goes against `docs/ui-behaviour.md`, "Modals": "Escape closes the topmost popup only, not the modal under it."
- The tooltip showing because "Close" has keyboard focus: one Escape hides only the tooltip. The same in a drawer opened with the keyboard, whose close button shows its tooltip at once.
- Nothing focused, the pointer over "Close": one Escape hides only the tooltip (`style-guide-modal.test.tsx`, "hides only a tooltip on Escape when nothing has focus").
- The calendar open in the example form and the pointer over "Close": one Escape closes both the calendar and the tooltip, and the form stays open.

## Acceptance criteria

- [x] With focus on another control in the modal and a tooltip showing by hover, Escape hides the tooltip and the modal stays open
- [x] A second Escape then asks the modal to close, as Escape does with no tooltip showing: a form with unsaved changes shows "Discard changes?"
- [x] What works today still does: Escape closes only the tooltip in the two other cases above, and only the popup when a select's list or the calendar is open inside a modal
- [x] A modal whose action runs still can't be closed by repeated Escape (`expectCannotClose`), a tooltip showing or not

## Required tests

Browser tests on `/style-guide`, in `style-guide-modal.test.tsx`:

- With focus on "Size" in the example modal and the pointer over "Close", Escape hides the tooltip and the modal stays open. Fails on today's code
- In the same state, a second Escape closes the modal
- With the tooltip showing because "Close" has keyboard focus, Escape hides it and the modal stays open. Passes on today's code; it guards the case a fix could break

In the route tests of a form modal and of a busy modal:

- Creating a **Job Application** with a half-filled form and the pointer over "Close": the first Escape hides the tooltip, the second shows "Discard changes?" (`createJobApplication.test.tsx`)
- Deleting a **Job Application** while the request is unanswered and the pointer is over "Close": the confirmation stays open after repeated Escape (`deleteJobApplication.test.tsx`). Passes on the code before this ticket: the busy confirmation already refused to close; it guards the case a fix could break

## Out of scope

- One Escape closing the calendar and a hover tooltip together. The form stays open, so nothing is lost.
