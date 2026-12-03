# JobTracker-UI

## Modals and forms

These rules apply to every modal and every form in the app. Build them once in the shared UI and reuse them; don't reimplement per feature.

### Modals

- Built on the native `<dialog>` element, opened modally.
- Animations are plain CSS. Introduce an animation library only if plain CSS gets too complicated.
- Opening zooms in and fades in; closing zooms out and fades out. The backdrop darkens slightly and blurs, animated in and out with the modal. With `prefers-reduced-motion`, use a plain fade with no zoom.
- While a modal is open, the page behind it can't scroll, can't be clicked and can't receive focus. Locking scroll must not shift the layout.
- Focus moves into the modal when it opens (the first field, or the safest button in a confirmation) and returns to the element that opened it when it closes.
- Escape and the close button mean "try to close": the modal closes, unless it holds a form with unsaved changes, in which case the discard confirmation opens on top. Clicking the backdrop does nothing.
- Modals can stack (a discard confirmation over a form modal). Escape acts on the topmost one only.
- A modal that represents a place in the app (a create or edit form) keeps its open state in the URL search params, so the back button closes it and a reload reopens it. Confirmations don't.
- On narrow screens, form modals fill the screen.

### Forms

- Enter submits the form from any single-line field: validation runs first, and data is sent only if everything is valid. In a multi-line field Enter inserts a new line and Ctrl/Cmd+Enter submits.
- On a failed validation, focus moves to the first invalid field and its error is announced.
- While submitting, the submit button is disabled and shows progress, and the form can't be closed.
- A form that creates or edits data has unsaved changes when its values differ from the ones it opened with (typing and then undoing doesn't count). Leaving it with unsaved changes asks first, by any route: Escape, close button, back button, an in-app link, or a programmatic navigation. The in-app cases show the discard confirmation ("Discard changes?" with "Keep editing" and "Discard"). Reloading or closing the tab uses the browser's own prompt.
- Login and register forms don't have the unsaved-changes guard.
- Forced navigations skip the unsaved-changes guard: the session ended, or the thing being edited no longer exists. The changes can't be saved anyway.

## Notifications and loading

These rules apply app-wide too. Build them once in the shared UI and reuse them.

### Notifications

- Toasts come from Sonner, mounted once at the app root and called only through the shared `notify` module (`notify.success`, `notify.info`, `notify.error`). Features never import Sonner directly.
- Position: top centre, with some space from the top edge of the screen. At most 3 are visible at a time. Each has a close button and can be swiped away. With `prefers-reduced-motion` they fade instead of sliding.
- Success and info toasts disappear after about 5 seconds, paused while hovered or focused. Error toasts stay until dismissed.
- **Success**: after every create, edit or delete, naming what changed. Toggling a flag is its own feedback and gets no toast.
- **Info**: explains a redirect the **User** didn't ask for (a page or record that doesn't exist, a session that expired or ended in another tab).
- **Error**: a failed action with no form to show it in, for example a rolled-back optimistic update. The text says what failed and what to do next.
- Form errors stay inline in the form, and load failures stay inline as an error state with a retry. A toast never replaces either.
- While a modal is open, everything that happens is reported inside the modal. Toasts fire only after it closes, because a toast outside an open `<dialog>` sits behind the backdrop and is inert.
- Silent corrections stay silent: invalid list params falling back to defaults, an out-of-range page moved to the last page, a logged-in **User** sent from login to home.

### Loading

- Every button that sends a request is the shared `Button` with its `isLoading` prop. While loading, the button is disabled, shows a small spinner beside its label, keeps its width, and sets `aria-busy`.
- Confirmations follow the form rule: they can't be closed while their action is running.
- Waiting for a page or section shows the shared spinner after about 300 ms, so fast responses never flash it. The list shows skeleton cards on its first load instead.
- Data already on screen stays visible while new data loads, slightly dimmed, with `aria-busy` on its container.
- With `prefers-reduced-motion`, the spinner pulses gently instead of spinning.

## Styling

These rules apply app-wide. The look itself (colours, type, spacing, shapes, building blocks) is in `.scratch/design/spec.md`.

- Colours, font sizes, spacing, radii, shadows and durations come from the token stylesheet. Component CSS never uses raw values.
- Every screen works in both the light and the dark theme; check both before finishing.
- Icons come only from `lucide-react`. An icon beside text is `aria-hidden`; an icon-only button has an accessible name.
- Features build screens from the shared building blocks in `shared/ui` and add no visual decisions of their own. Shared UI knows nothing about the domain: the job-applications domain maps each **Status** to a badge tone and icon.

## Before finishing work

Run these and fix whatever they report; CI runs the same scripts:

- `npm run check`: oxlint, stylelint, the Prettier check and type checking. `npm run format` fixes formatting and import order.
- `npm test`: the unit tests and the browser route tests, headless.

## Coding standards

How code is written, and what a review checks in a diff: `CODING_STANDARDS.md`.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) plus `done` once a ticket's work is committed, recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
