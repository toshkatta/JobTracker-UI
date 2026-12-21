# 06: Edit a job application in a modal

**What to build:** On a detail page, a **User** presses Edit and the same form opens in a modal over the page, already filled in. They change anything, including moving the **Status** back to an earlier one, save, and see the change on the detail page and in the list straight away. Like create's, the modal isn't in the URL. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 05 (Create a job application in a modal)

**Status:** done

- [x] Edit on the detail page opens the edit modal with the shared form prefilled (**Applied On** shown in the viewer's time zone); its open state lives in the detail page, not the URL (`docs/ui-behaviour.md`, "Modals")
- [x] Saving sends the whole record with PUT; an untouched **Applied On** is sent back exactly as received; updates the detail query and invalidates list queries; closes the modal
- [x] Saving with no unsaved changes closes the modal without a request (the backend would move `updatedAt` on any PUT)
- [x] Saving an edit on a **Job Application** deleted elsewhere redirects to the list with the "couldn't find" toast, like the detail page
- [x] A save answered with 404 (deleted while being edited) closes the modal and runs the same redirect, skipping the unsaved-changes guard
- [x] Other failed saves show the form's failure texts from ticket 05 and keep the modal open
- [x] After a successful save, once the modal has closed, the success toast "Saved changes to {position} at {company}"; saving unchanged shows no toast
- [x] Route-level browser tests (MSW) cover: prefilled values; untouched **Applied On** sent back unchanged; saving unchanged sends no request; changing **Status** from **Rejected** to **Applied** succeeds; detail and list show the change, with the toast after the modal closes; backend field errors on their fields; a 500 shows the form-level text; a save answered with 404 lands on the list with the "couldn't find" toast and no discard confirmation
- [x] Playwright e2e: edit a **Job Application**'s **Status** against the real backend and see it updated

## Comments

- **Choices the ticket and spec leave to the implementer.** The modal's title is "Edit job application" and its submit button "Save changes", echoing the toast; the Edit button sits before Delete and carries Lucide's `Pencil` icon, as Delete carries `Trash2`.
- **"No unsaved changes" is React Hook Form's `isDirty`**, which compares the values with the ones the form opened with, so changing a field and changing it back counts as unchanged (`docs/ui-behaviour.md`, "Forms"). Ticket 07's guard can read the same measure.
- **"Untouched Applied On" means the same moment, to the millisecond**: a `Date` can't hold the API's microseconds, so when the form's Applied On is the moment it opened with, the API's own string goes back instead of `toISOString()`'s.
- **A closed modal keeps its fields in the page**, hidden in the closed `<dialog>`, so the detail page's test now finds the **Status** badge through the page's text rather than `getByText('Interview')`, which also found the edit form's select.

- **Every 404 on the detail page now leaves through one hook**, `useLeaveMissingJobApplication`: the refetch path (switching back to the tab) navigates first and shows the toast after, as saving and deleting already did. In review, an edit modal open during that refetch looked like it left the toast showing over the modal, against the spec's "Not found" ("the modal closes first and the toast shows after"). The **User** chose to move the path onto the hook: "I'm thinking 2". The test `closes the edit modal before the message when switching back to the tab finds the Job Application deleted` passed before the change. Watching the page showed the toast only appears once the page, and the modal with it, has gone, so the change makes that order hold by design rather than by how React and the toast library happen to time their renders.
