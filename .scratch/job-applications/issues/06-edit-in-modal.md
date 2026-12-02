# 06: Edit a job application in a modal

**What to build:** On a detail page, a **User** presses Edit and the same form opens in a modal over the page, already filled in. They change anything, including moving the **Status** back to an earlier one, save, and see the change on the detail page and in the list straight away. The modal's open state lives in the URL like create's. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 05 (Create a job application in a modal)
**Requires API:** the six statuses, `appliedOn`, `createdAt`, `updatedAt` and the `appliedOn,desc` default sort in the OpenAPI document (regenerate the API types once they exist)

**Status:** ready-for-agent

- [ ] `dialog=edit` in the detail page's search params opens the edit modal with the shared form prefilled; back closes it; reload reopens it
- [ ] Saving sends the whole record with PUT; updates the detail query and invalidates list queries; closes the modal, replacing its history entry
- [ ] `dialog=edit` on a missing **Job Application** is ignored and the not-found state shows
- [ ] Route-level browser tests (MSW) cover: prefilled values; changing **Status** from **Rejected** to **Applied** succeeds; detail and list show the change; backend field errors on their fields; back closes the modal
- [ ] Playwright e2e: edit a **Job Application**'s **Status** against the real backend and see it updated
