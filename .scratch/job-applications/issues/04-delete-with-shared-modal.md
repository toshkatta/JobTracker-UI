# 04: Delete a job application (introduces the shared modal)

**What to build:** On a detail page, a **User** presses Delete and a confirmation zooms in over a darkened, blurred page, naming the company and position and warning that its **Notes** go too, with Cancel focused first. Confirming deletes the **Job Application** and lands on the list without it; cancelling changes nothing. This builds the app's shared modal and confirmation following the "Modals and forms" rules in `CLAUDE.md`, so every later modal behaves the same. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 02 (Open a job application's detail page)
**Requires API:** the six statuses, `appliedOn`, `createdAt`, `updatedAt` and the `appliedOn,desc` default sort in the OpenAPI document (regenerate the API types once they exist)

**Status:** ready-for-agent

- [ ] A shared modal on the native `<dialog>` element, opened modally: zoom-and-fade in and out, a backdrop that darkens slightly and blurs, animated with it, in plain CSS including the exit animation; a plain fade with `prefers-reduced-motion`
- [ ] While open: page scroll locked without layout shift; the page behind can't be clicked or focused
- [ ] Focus moves into the modal on open and returns to the opener on close
- [ ] Escape and the close button close it; a click on the backdrop does nothing; a "request close" hook lets content veto closing; stacked modals respond to Escape only on the topmost
- [ ] A shared confirmation on the same modal: title, message, a safe action focused first, a destructive action
- [ ] Delete on the detail page uses the confirmation; confirming calls the delete endpoint, invalidates the list, removes the detail query and navigates to the default list view
- [ ] Route-level browser tests (MSW) cover: confirmation content and initial focus; cancel and Escape change nothing and return focus to Delete; backdrop click does nothing; the page behind can't be clicked or scrolled while open; confirm deletes and lands on the list without the item; with reduced motion emulated the modal still opens and closes
- [ ] Playwright e2e: delete a **Job Application** against the real backend and see it gone from the list
