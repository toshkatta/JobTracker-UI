# 02: Add a note

**What to build:** At the end of the **Notes** list a **User** writes a new **Note**, optionally flags it important, presses Ctrl/Cmd+Enter (Enter adds a new line), and sees it appear last while the box clears for the next one. Empty, whitespace-only or over-long text is caught before sending, with a remaining-characters counter as the 2000 limit nears, and backend messages land on the field. Leaving the page with text in the box asks first. See the parent spec, `.scratch/notes/spec.md`, and the "Modals and forms" rules in `docs/ui-behaviour.md`.

**Blocked by:** 01 (See a job application's notes)

**Status:** ready-for-agent

- [ ] An inline composer using the shared form behaviour: multi-line content and an important checkbox, both labelled
- [ ] Form schema: content required, not only whitespace, at most 2000 characters counted in Unicode code points as the API counts them (an emoji counts as 1); unit tested at the edge values: 2000 characters accepted and 2001 rejected, 2000 emoji accepted and 2001 rejected
- [ ] Ctrl/Cmd+Enter submits; Enter inserts a new line; the submit is the shared `Button`, loading while saving
- [ ] A remaining-characters counter, counting code points like the schema, appears as the limit nears and is announced politely
- [ ] On success the form resets, the created **Note** from the response is appended to the cached **Notes** (no optimistic update) so it appears last, and the success toast "Note added" shows
- [ ] Backend field errors mapped with the auth error-mapping function (backend text shown as-is); other failures, including a 400 without `errors`, show a form-level message; a "Job application not found" 404 runs the not-found redirect, skipping the unsaved-changes guard
- [ ] The shared unsaved-changes guard applies: leaving the page with text in the composer opens the discard confirmation (in-app) or the browser prompt (reload/close)
- [ ] Route-level browser tests (MSW) cover: Ctrl/Cmd+Enter saves; Enter adds a line; whitespace-only and over-limit rejected without a request; counter near the limit; reset, new **Note** last and the toast; important flag sent; backend field error; leaving with text asks first, through the detail page's back link (an in-app link; `job-applications/07` couldn't test one, since a modal makes the page behind it inert) and through the browser back button
- [ ] Playwright e2e: add a **Note** containing a line break against the real backend and see it shown with the line break
