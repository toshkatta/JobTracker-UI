# 11: Say what failed in a note's toast, and nothing once the session has ended

**What to build:** A **User** who deletes or flags a **Note** and then moves on can tell from the toast what failed. Once their session has ended, no toast about a **Note** they added, deleted or flagged shows on the login page or to the next **User**. `job-applications/14` decides both rules for deleting a **Job Application**; this brings the **Note** actions in line. See "Composer (adding)", "Important toggle", "Deleting" and "Errors" in the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** `job-applications/14` (Leave for the list the moment a delete is confirmed)

**Status:** done

## Rules this changes

- The parent spec's "Errors": "a failure with no response says "Can't reach the server. Check your connection."" That stays for the composer and the edit modal, which are still on screen to give the context.
- The parent spec's "Important toggle" and "Deleting": their toasts show wherever the **User** is. "Composer (adding)": "Note added" shows on success.
- `docs/ui-behaviour.md`, "Notifications", as `job-applications/14` leaves it, naming the **Note** actions as still to follow.
- `docs/ui-behaviour.md`, "Notifications": a failed optimistic change's toast names the record "when several can be unanswered at once". A **Note**'s doesn't.

## Decisions

1. **The texts when no answer arrives**: "Couldn't delete the note. Check your connection." and "Couldn't update the note. Check your connection.", beside today's "Couldn't delete the note. Try again." and "Couldn't update the note. Try again."
2. **Naming the Note**: its text isn't quoted, since the **Note** shows again, or its flag changes back, on its own page.

## Acceptance criteria

- [x] A **Note** delete or flag change that gets no answer shows an error toast that says what failed, in the words of decision 1; the other failures' toasts stay as they are
- [x] No toast about adding, deleting or flagging a **Note**, for a success, a "Note not found" or any other failure, shows once the session it was made in has ended: by "Log out", by expiring (the request's own 401 included), by a logout in another tab, or by a login there of another **User** or one the app can't confirm. After the same **User**'s login in another tab it still shows, and an answer that arrives before the app knows who logged in waits for that, as in `job-applications/14`. "Log out" doesn't wait for a delete or a flag change
- [x] The parent spec ("Composer (adding)", "Important toggle", "Deleting", "Errors") and `docs/ui-behaviour.md` ("Notifications") say so
- [x] Route-level browser tests (MSW) cover: the no-answer toast of a delete and of a flag change; logging out before the answer shows no toast on the login page, for a delete that succeeds, a delete that gets no answer and a flag change that gets no answer (all fail on today's code); a session that expires on the delete's own request shows only "Your session expired. Log in again."; a logout, and another **User**'s login, in another tab before the answer show no toast about the **Note**; a logout in another tab while a **Note** is being added shows no "Note added" (fails on today's code)

## Comments

- Found while planning `job-applications/14`, and run on `2da7717` in a throwaway browser test that logged out before the answer. On the login page, a delete that succeeded showed "Note deleted"; a delete and a flag change that got no answer each showed "Can't reach the server. Check your connection." Adding a **Note** while another tab logged out showed "Note added" there too. The other ways a session ends weren't run. Asked whether to write this ticket and keep 14 to **Job Applications**, the **User** answered "yes, update ticket 14 and write the Notes ticket". Asked whether it should cover adding too, they answered "go with your recommendations", which was yes.
- Offered a recommendation for each of the two open questions, now decisions 1 and 2, the **User** answered "go with your recommendations". Told afterwards that not quoting the **Note** goes against the naming rule in `docs/ui-behaviour.md`, with two deletes failing at once as the example, they chose "Don't quote it (Recommended)" again.
- Compared with the written rules before coding: no conflicts beyond that one.
- "Job application not found" on a new **Note** is one of the "any other failure" cases of the second criterion, so leaving for the list with its toast waits for the check of who logged in too.
- The ticket leaves open when the "New note" box empties if the answer arrives during that check. Kept as today: at once.
- The review found that a flag and a delete of the same **Note**, both failing during that check, showed a toast each. The delete's alone shows now, also when the delete is confirmed during the check, each with a test that failed before its fix.
