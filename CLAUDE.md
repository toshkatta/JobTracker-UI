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

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
