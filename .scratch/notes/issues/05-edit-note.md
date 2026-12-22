# 05: Edit a note in a modal

**What to build:** A **User** chooses Edit on a **Note** and the shared form opens in a modal over the detail page, filled in with its text and important flag. They change it, save, and see it updated in place, now marked "updated" with the time. After the modal closes, a "Note saved" toast confirms it. Saving without changing anything just closes the modal, with no toast. The modal behaves like every other: it isn't in the URL, and unsaved changes are never lost without asking. See the parent spec, `.scratch/notes/spec.md`, and the "Modals and forms" rules in `docs/ui-behaviour.md`.

**Blocked by:** 04 (Mark a note important)

**Status:** done

- [x] Each **Note** has an icon-only "Edit note" button with the blue pencil (`iconTone="blue"`), between the important toggle and Delete, that moves nothing but the modal, which zooms in as every modal does; it opens the edit modal for that **Note**, held in the detail page's state, not the URL
- [x] The edit modal uses the shared modal and form behaviour, prefilled; same schema as the composer; Ctrl/Cmd+Enter submits
- [x] Saving sends the whole **Note** with PUT, writes the **Note** from the response into the cached list, closes the modal, then shows the success toast "Note saved"; the submit is the shared `Button`, loading while saving; a 404 uses the handling from 03 (its toast shows after the modal closes)
- [x] Saving with no unsaved changes closes the modal without a request (any PUT moves `updatedAt`)
- [x] An edit saved while the same **Note**'s flag is unanswered waits for that answer before it is sent, the submit loading meanwhile
- [x] Route-level browser tests (MSW) cover: prefilled values; saved text updated in place with "updated" and the toast after closing; saving unchanged sends no request; unsaved changes ask before closing; an edit waiting for the flag's answer
- [x] Playwright e2e against the real backend: add a **Note**, mark it important, edit its text, reload and see both changes kept with "updated", delete it

## Comments

- The Edit action was to name its **Note**. In `notes/04` the **User** dropped that for the other two buttons ("we don't need the date"; "can we also change the delete not tooltip to just delete or delete note or something") and chose "blue for edit". Offered this correction in the retro after 04, they answered "all of them". Asked whether it should sit between the flag and Delete, they answered "yes to all".
- The ticket and spec didn't say what happens when an edit is saved while the same **Note**'s flag is unanswered. Asked, with disabling Edit meanwhile as the other choice, the **User** chose "Edit's save waits". They were told that when the flag fails, its error toast shows after the modal closes, even though the edit may have saved the flag.
- When the edited **Note** was deleted elsewhere, its Edit button goes with it, and `docs/ui-behaviour.md` sends focus to the "Notes" heading. Asked where to build that, the **User** chose "Add it to notes/09".
- Found in the code review and run in browser tests: an unanswered flag and an edit that both found the **Note** gone showed "That note no longer exists." twice, and "Edit note" pressed while the modal was still closing after a save did nothing. The toast now shows once, and the press opens the modal, with "Note saved" held until it closes. Asked "Are you happy with the single toast", the **User** answered "yes".
- Left to the implementer: the modal is titled "Edit note", its fields are "Note" and "Important", its submit is "Save changes" as for a **Job Application**, and both fields are locked while saving, as in the new-**Note** box.
- Reviewing the pull request, the **User** found that "in the edit modal the important label takes up the whole row and I can click on the empty space on the right of the text to toggle it". The shared checkbox is now only as wide as its text, as every field's label is; an option in the multi-select is still its whole row.
