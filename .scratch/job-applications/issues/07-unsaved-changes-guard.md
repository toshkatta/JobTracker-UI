# 07: Never lose unsaved changes

**What to build:** A **User** who has changed anything in a create or edit form is always asked "Discard changes?" before the form goes away, however they try to leave: Escape, the close button, the browser's back button, an in-app link, or a navigation the app triggers. The question opens as a confirmation stacked on top of the form; "Keep editing" (focused first) or Escape returns to the form with everything intact, and "Discard" leaves. Changing a field and changing it back counts as unchanged. Reloading or closing the tab shows the browser's own prompt. This completes the "Modals and forms" rules in `docs/ui-behaviour.md`, and edit gets it automatically through the shared form. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 05 (Create a job application in a modal)

**Status:** ready-for-agent

- [ ] The shared form tracks unsaved changes against its starting values
- [ ] With unsaved changes, the modal's request-close (Escape, close button) opens the discard confirmation on top instead of closing
- [ ] With unsaved changes, browser back, in-app links and programmatic navigation are blocked through the router's navigation blocker and open the same confirmation
- [ ] "Keep editing" and Escape in the confirmation return to the form with values intact; "Discard" completes the original action
- [ ] With unsaved changes, reload or closing the tab triggers the browser's native prompt
- [ ] A successful save never triggers the guard; login and register don't use it
- [ ] Forced navigations skip the guard: the session ended, or the **Job Application** being edited no longer exists (the not-found redirect)
- [ ] Route-level browser tests (MSW) cover each way out a modal form has, with and without changes (Escape, the close button, the browser back button), "Keep editing", Escape in the confirmation, "Discard", and change-then-revert counting as unchanged
- [ ] Playwright e2e: with unsaved changes, reloading shows the browser's native prompt

## Comments

- **Two ways out have no producer here.** While a modal is open the page behind it is inert, so no in-app link can be pressed, and the only navigations the app makes on its own with a form open are forced ones, which skip the guard. The router's navigation blocker still covers both. `notes/02` tests the in-app link, because its composer sits on the page; a programmatic navigation that should ask first has no producer yet.
