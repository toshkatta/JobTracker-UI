# 03: Delete a note

**What to build:** A **User** chooses Delete on a **Note** and the shared confirmation opens, showing the start of that **Note**'s text so they know which one it is, with Cancel focused first. Confirming closes the confirmation and removes the **Note** at once, with a "Note deleted" toast once the server agrees, and puts it back with an error toast if deleting fails; cancelling changes nothing. If the **Note** is already gone (deleted elsewhere), they see a toast saying so and an up-to-date list instead of an error. If the whole **Job Application** is gone, they're taken to the list with a toast explaining why. See the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** 01 (See a job application's notes), 07 (Hold toasts while a modal is open)

**Status:** ready-for-agent

- [ ] Each **Note** has a Delete action whose accessible name identifies the **Note**
- [ ] A pure excerpt function (truncate at a word boundary with an ellipsis), unit tested, used in the confirmation
- [ ] The shared confirmation, Cancel focused first, closing at once on confirm; the **Note** is removed from the cached list optimistically (snapshot kept) and the endpoint called; on success the toast "Note deleted"; on failure the snapshot is restored with the error toast "Couldn't delete the note. Try again."
- [ ] Reusable 404 handling for any **Note** request, read from the problem `title`: "Note not found" shows the info toast "That note no longer exists.", then refetches the **Notes**; "Job application not found" runs the job-applications not-found redirect (list, "couldn't find" toast, unsaved-changes guard skipped)
- [ ] Route-level browser tests (MSW) cover: excerpt shown; cancel and Escape change nothing; confirm removes the **Note** before the response arrives and shows "Note deleted" on success; a failed delete restores it with the error toast; "Note not found" shows its toast and refreshes the list; "Job application not found" redirects to the list with its toast
