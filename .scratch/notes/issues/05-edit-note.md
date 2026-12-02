# 05: Edit a note in a modal

**What to build:** A **User** chooses Edit on a **Note** and the shared form opens in a modal over the detail page, filled in with its text and important flag. They change it, save, and see it updated in place, now marked "edited" with the time. The modal behaves like every other: its open state is in the URL so back closes it and reload reopens it, and unsaved changes are never lost without asking. See the parent spec, `.scratch/notes/spec.md`, and the "Modals and forms" rules in `CLAUDE.md`.

**Blocked by:** 04 (Mark a note important)
**Requires API:** `PUT /api/job-applications/{id}/notes/{noteId}` and `updatedAt` on **Notes** (backend note-editing and statuses-and-dates work)

**Status:** ready-for-agent

- [ ] Each **Note** has an Edit action naming the **Note**; it sets `dialog=edit-note` and the **Note**'s id in the detail page's search params
- [ ] The edit modal uses the shared modal and form behaviour, prefilled; same schema as the composer; Ctrl/Cmd+Enter submits
- [ ] Back closes the modal (through the unsaved-changes guard); reload reopens it; a `dialog=edit-note` naming a missing **Note** is ignored
- [ ] Saving sends the whole **Note** with PUT, invalidates the **Notes** query, closes the modal replacing its history entry; a 404 uses the handling from 03
- [ ] A pure "edited" detection function (updated later than created), unit tested; edited **Notes** show "edited <time>"
- [ ] Route-level browser tests (MSW) cover: prefilled values; URL param set; back closes; reload reopens; saved text updated in place with "edited"; unsaved changes ask before closing; missing **Note** param ignored
- [ ] Playwright e2e against the real backend: add a **Note**, mark it important, edit its text, reload and see both changes kept with "edited", delete it
