# 06: Edit a job application in a modal

**What to build:** On a detail page, a **User** presses Edit and the same form opens in a modal over the page, already filled in. They change anything, including moving the **Status** back to an earlier one, save, and see the change on the detail page and in the list straight away. Like create's, the modal isn't in the URL. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 05 (Create a job application in a modal)

**Status:** ready-for-agent

- [ ] Edit on the detail page opens the edit modal with the shared form prefilled (**Applied On** shown in the viewer's time zone); its open state lives in the detail page, not the URL (`docs/ui-behaviour.md`, "Modals")
- [ ] Saving sends the whole record with PUT; an untouched **Applied On** is sent back exactly as received; updates the detail query and invalidates list queries; closes the modal
- [ ] Saving with no unsaved changes closes the modal without a request (the backend would move `updatedAt` on any PUT)
- [ ] Saving an edit on a **Job Application** deleted elsewhere redirects to the list with the "couldn't find" toast, like the detail page
- [ ] A save answered with 404 (deleted while being edited) closes the modal and runs the same redirect, skipping the unsaved-changes guard
- [ ] Other failed saves show the form's failure texts from ticket 05 and keep the modal open
- [ ] After a successful save, once the modal has closed, the success toast "Saved changes to {position} at {company}"; saving unchanged shows no toast
- [ ] Route-level browser tests (MSW) cover: prefilled values; untouched **Applied On** sent back unchanged; saving unchanged sends no request; changing **Status** from **Rejected** to **Applied** succeeds; detail and list show the change, with the toast after the modal closes; backend field errors on their fields; a 500 shows the form-level text; a save answered with 404 lands on the list with the "couldn't find" toast and no discard confirmation
- [ ] Playwright e2e: edit a **Job Application**'s **Status** against the real backend and see it updated
