# 05: Edit a note in a modal

**What to build:** A **User** chooses Edit on a **Note** and the shared form opens in a modal over the detail page, filled in with its text and important flag. They change it, save, and see it updated in place, now marked "updated" with the time. After the modal closes, a "Note saved" toast confirms it. Saving without changing anything just closes the modal, with no toast. The modal behaves like every other: its open state is in the URL so back closes it and reload reopens it, and unsaved changes are never lost without asking. See the parent spec, `.scratch/notes/spec.md`, and the "Modals and forms" rules in `docs/ui-behaviour.md`.

**Blocked by:** 04 (Mark a note important)

**Status:** ready-for-agent

- [ ] Each **Note** has an Edit action naming the **Note**; it sets `dialog=edit-note` and the **Note**'s id (validated as a UUID) in the detail page's search params
- [ ] The edit modal uses the shared modal and form behaviour, prefilled; same schema as the composer; Ctrl/Cmd+Enter submits
- [ ] Back closes the modal (through the unsaved-changes guard); reload reopens it; a `dialog=edit-note` naming a malformed id or a missing **Note** drops the param (replacing the URL) and shows the info toast "That note no longer exists."
- [ ] Saving sends the whole **Note** with PUT, writes the **Note** from the response into the cached list, closes the modal replacing its history entry, then shows the success toast "Note saved"; the submit is the shared `Button`, loading while saving; a 404 uses the handling from 03 (its toast shows after the modal closes)
- [ ] Saving with no unsaved changes closes the modal without a request (any PUT moves `updatedAt`)
- [ ] A pure "updated" detection function (updated later than created, comparing parsed times, never raw strings), unit tested including microsecond timestamps; such **Notes** show "updated <time>"
- [ ] Route-level browser tests (MSW) cover: prefilled values; URL param set; back closes; reload reopens; saved text updated in place with "updated" and the toast after closing; saving unchanged sends no request; unsaved changes ask before closing; missing or malformed **Note** param dropped with its toast
- [ ] Playwright e2e against the real backend: add a **Note**, mark it important, edit its text, reload and see both changes kept with "updated", delete it
