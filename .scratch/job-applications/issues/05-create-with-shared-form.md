# 05: Create a job application in a modal (introduces the shared form behaviour)

**What to build:** From the list, a **User** opens "New job application" in a modal over the list, fills in company, position, **Status** (defaulting to **Applied**), **Applied On** (defaulting to today) and an optional salary, presses Enter, and lands on the new **Job Application**'s detail page, with the list already up to date. Invalid input is caught before sending and the backend's messages land on the right fields. The modal's open state lives in the URL, so back closes it and reload reopens it, and on a phone it fills the screen. This builds the app's shared form behaviour following the "Modals and forms" rules in `CLAUDE.md`. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 02 (Open a job application's detail page), 04 (Delete a job application)
**Requires API:** the six statuses, `appliedOn`, `createdAt`, `updatedAt` and the `appliedOn,desc` default sort in the OpenAPI document (regenerate the API types once they exist)

**Status:** ready-for-agent

- [ ] Shared form behaviour around React Hook Form: Enter submits from single-line fields and Ctrl/Cmd+Enter from multi-line ones; validation runs first; on failure focus moves to the first invalid field and errors are announced; while submitting the submit button is disabled, shows progress, and the containing modal can't close
- [ ] One job-application form (Zod schema): company and position required, at most 100 characters; **Status** required; **Applied On** required, not in the future; salary optional whole number ≥ 0
- [ ] `dialog=new` in the list's search params opens the create modal; opening pushes a history entry so back closes it; reload reopens it
- [ ] Backend problem+json field errors mapped onto fields with the auth error-mapping function; other failures show a form-level message and keep the modal open
- [ ] On success: list queries invalidated, the modal closes and the app navigates to the new detail page, replacing the modal's history entry
- [ ] The empty-state and list "New job application" buttons open it; on narrow screens the modal fills the screen
- [ ] Route-level browser tests (MSW) cover: opening sets the URL; defaults; Enter with invalid data focuses the first invalid field and sends nothing; Enter with valid data saves; backend field errors on their fields; can't close while saving; success lands on detail and the list shows the new item; back closes the modal; reload with `dialog=new` reopens it
- [ ] Playwright e2e: create a **Job Application** using only the keyboard against the real backend and see it on its detail page and at the top of the list
