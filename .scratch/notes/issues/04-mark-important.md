# 04: Mark a note important

**What to build:** A **User** flags or unflags any **Note** as important with one click. The toggle shows it's working, then reflects the saved state; an error shows next to that **Note**, and a **Note** that no longer exists is handled like it is on delete. See the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** 01 (See a job application's notes), 03 (Delete a note)
**Requires API:** `PUT /api/job-applications/{id}/notes/{noteId}` (backend note-editing work; regenerate the API types once it exists)

**Status:** ready-for-agent

- [ ] A toggle button on each **Note** exposing its pressed state and naming the **Note** it acts on
- [ ] Clicking sends the whole **Note** with PUT: content unchanged, flag flipped; no optimistic update
- [ ] Disabled while in flight; shows the saved state afterwards; the **Notes** query is invalidated
- [ ] Other failures show an inline message on that **Note**; a 404 uses the "**Note** no longer exists" handling from 03
- [ ] Route-level browser tests (MSW) cover: the request body (unchanged content, flipped flag); disabled while saving; saved state shown; inline error; 404 handling
