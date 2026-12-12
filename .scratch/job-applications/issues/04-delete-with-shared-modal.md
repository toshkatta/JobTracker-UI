# 04: Delete a job application (introduces the shared modal)

**What to build:** On a detail page, a **User** presses Delete and a confirmation zooms in over a darkened, blurred page, naming the company and position and warning that its **Notes** go too, with Cancel focused first. Confirming deletes the **Job Application** and lands on the list without it; cancelling changes nothing. This builds the app's shared modal and confirmation following the "Modals and forms" rules in `docs/ui-behaviour.md`, so every later modal behaves the same. It is also the first success toast, using the shared `notify` from auth. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 02 (Open a job application's detail page), design/06 (A select whose list matches the design)

**Status:** ready-for-agent

- [ ] A shared modal on the native `<dialog>` element, opened modally: zoom-and-fade in and out, a backdrop that darkens slightly and blurs, animated with it, in plain CSS including the exit animation, styled per the design spec (16px radius, modal shadow, backdrop colour and blur); a plain fade with `prefers-reduced-motion`
- [ ] While open: page scroll locked without layout shift; the page behind can't be clicked or focused
- [ ] Focus moves into the modal on open and returns to the opener on close
- [ ] The modal provides the shared popup container (`design/06`), so select lists and tooltips opened inside it render inside the `<dialog>`
- [ ] Escape and the close button close it; a click on the backdrop does nothing; a "request close" hook lets content veto closing; stacked modals respond to Escape only on the topmost
- [ ] A shared confirmation on the same modal: title, message, a safe action focused first, a destructive action that either closes it at once or runs an async action (the shared `Button` loading, the confirmation unable to close, a failure shown inside it)
- [ ] Delete on the detail page uses the confirmation with an async action; confirming calls the delete endpoint, invalidates the list, removes the detail query, navigates to the default list view and, after the modal has closed, shows the success toast "Deleted {position} at {company}"
- [ ] A failed delete shows its error inside the confirmation, which stays open with the button enabled: "Couldn't delete the job application. Try again.", or "Can't reach the server. Check your connection." when the request gets no answer; no toast fires while the modal is open
- [ ] A delete answered with 404 (already deleted elsewhere) closes the confirmation and runs the not-found redirect: the default list view, then the "couldn't find" toast
- [ ] Route-level browser tests (MSW) cover: confirmation content and initial focus; cancel and Escape change nothing and return focus to Delete; backdrop click does nothing; the page behind can't be clicked or scrolled while open; the delete button is loading and Escape does nothing while deleting; confirm deletes and lands on the list without the item, with the toast; a 500 and a request with no answer each show their text inside the confirmation and no toast is rendered behind the open dialog; a 404 lands on the list with the "couldn't find" toast; with reduced motion emulated the modal still opens and closes
- [ ] Playwright e2e: delete a **Job Application** against the real backend and see it gone from the list
