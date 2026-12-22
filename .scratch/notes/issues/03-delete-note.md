# 03: Delete a note

**What to build:** A **User** chooses Delete on a **Note** and the shared confirmation opens, showing the start of that **Note**'s text so they know which one it is, with Cancel focused first. Confirming closes the confirmation and removes the **Note** at once, with a "Note deleted" toast once the server agrees, and puts it back with an error toast if deleting fails; cancelling changes nothing. If the **Note** is already gone (deleted elsewhere), they see a toast saying so and an up-to-date list instead of an error. If the whole **Job Application** is gone, they're taken to the list with a toast explaining why. See the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** 01 (See a job application's notes), 07 (Hold toasts while a modal is open)

**Status:** done

- [x] Each **Note** has a Delete action whose accessible name identifies the **Note**
- [x] A pure excerpt function (truncate at a word boundary with an ellipsis), unit tested, used in the confirmation
- [x] The shared confirmation, Cancel focused first, closing at once on confirm; the **Note** is hidden at once and stays hidden, whatever reloads the list, until the endpoint answers; on success it is taken off the cached list, with the toast "Note deleted"; on failure only that **Note** shows again in its place, keeping whatever changed meanwhile, with the error toast "Couldn't delete the note. Try again." ("Can't reach the server. Check your connection." when no answer arrives, as the spec says)
- [x] While the delete is unanswered the page stays usable. When the **User** leaves it, the delete goes on and its toast shows wherever they are; a "Job application not found" answer that arrives after they left shows no toast and moves them nowhere
- [x] Reusable 404 handling for any **Note** request, read from the problem `title`: "Note not found" shows the info toast "That note no longer exists.", then refetches the **Notes**; "Job application not found" runs the job-applications not-found redirect (list, "couldn't find" toast, unsaved-changes guard skipped)
- [x] Route-level browser tests (MSW) cover: excerpt shown; cancel and Escape change nothing; confirm removes the **Note** before the response arrives and shows "Note deleted" on success; a failed delete restores it with the error toast, and only it when another **Note** was deleted and one added meanwhile; "Note not found" shows its toast and refreshes the list; "Job application not found" redirects to the list with its toast; a delete answered after the **User** left the page, for success, failure and "Job application not found"

## Comments

- The ticket didn't say what happens when the **User** leaves while a delete is unanswered. Offered that the delete carries on and its toast shows wherever they are, and that a late "Job application not found" does nothing once they are on another page, the **User** answered "yes".
- The ticket and the spec said the snapshot of the list is restored on failure. With a second delete or a new **Note** meanwhile, that would bring back a deleted **Note** and drop a saved one. Asked what should come back, the **User** chose "Only that Note". The spec and ticket 04 say so too.
- The ticket said the **Note** is removed from the cached list optimistically. In a first attempt (run in a browser test), switching back to the tab before the answer reloaded that list and showed the **Note** again until the answer arrived. Offered hiding any **Note** whose delete is unanswered instead, and taking it off the cached list once the server confirms, the **User** chose "Hide while deleting". The spec says so too.
- The detail page stayed mounted when it went from one **Job Application** to another, so an open confirmation stayed over the second, and a late "Job application not found" for the first sent the **User** away from it (both run in browser tests). Each **Job Application** now gets a fresh page.
- "Job application not found" on a delete reloads the **Notes**, whose own 404 runs the redirect. So it also works when the **User** left the page and came back before the answer, and does nothing when they are elsewhere.
- The question about a failed delete said the important toggle in 04 would follow the same answer, "Only that Note"; ticket 04 and the spec's toggle say so.
- Left to the implementer: the button is an icon after the important badge, named "Delete note from 3 Dec 2026, 11:15", so two **Notes** written in the same minute share a name and the confirmation's text tells them apart; the excerpt is one line of at most 80 characters, plus the ellipsis; the confirmation is titled "Delete this note?".
