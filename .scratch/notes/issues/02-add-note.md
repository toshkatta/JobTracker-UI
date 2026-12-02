# 02: Add a note

**What to build:** At the end of the **Notes** list a **User** writes a new **Note**, optionally flags it important, presses Ctrl/Cmd+Enter (Enter adds a new line), and sees it appear last while the box clears for the next one. Empty, whitespace-only or over-long text is caught before sending, with a remaining-characters counter as the 2000 limit nears, and backend messages land on the field. Leaving the page with text in the box asks first. See the parent spec, `.scratch/notes/spec.md`, and the "Modals and forms" rules in `CLAUDE.md`.

**Blocked by:** 01 (See a job application's notes)
**Requires API:** `POST /api/job-applications/{id}/notes` (current API)

**Status:** ready-for-agent

- [ ] An inline composer using the shared form behaviour: multi-line content and an important checkbox, both labelled
- [ ] Form schema: content required, not only whitespace, at most 2000 characters; unit tested
- [ ] Ctrl/Cmd+Enter submits; Enter inserts a new line; submit disabled with progress while saving
- [ ] A remaining-characters counter appears as the limit nears and is announced politely
- [ ] On success the form resets and the **Notes** query is invalidated; the new **Note** appears last
- [ ] Backend field errors mapped with the auth error-mapping function; other failures show a form-level message
- [ ] The shared unsaved-changes guard applies: leaving the page with text in the composer opens the discard confirmation (in-app) or the browser prompt (reload/close)
- [ ] Route-level browser tests (MSW) cover: Ctrl/Cmd+Enter saves; Enter adds a line; whitespace-only and over-limit rejected without a request; counter near the limit; reset and new **Note** last; important flag sent; backend field error; leaving with text asks first
- [ ] Playwright e2e: add a **Note** containing a line break against the real backend and see it shown with the line break
