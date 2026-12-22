# 08: One toast when you delete a job application yourself

**What to build:** A **User** who deletes a **Job Application** while one of its **Notes** is still being deleted sees only "Deleted <position> at <company>". Today they can also see "Couldn't find that job application. It may have been deleted.", because the **Note**'s late answer says the **Job Application** is gone while its page is still closing the confirmation. See "Errors" in the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** 03 (Delete a note)

**Status:** done

- [x] From the moment the **User** confirms deleting the **Job Application**, "Job application not found" on any other request from its page (its **Notes**, a **Note** delete, a refetch) shows no toast and doesn't leave the page: the delete's own answer does both
- [x] The delete's own outcomes stay as they are: success goes to the list with "Deleted …"; a 404 goes there with the "couldn't find" toast; any other failure, or no answer, shows its message in the confirmation
- [x] After a failed delete, "Job application not found" on another request sends the **User** to the list with its toast again, including one that was answered while the delete was unanswered
- [x] Route-level browser tests (MSW) cover: a **Note** delete answered "Job application not found" just after the **Job Application**'s own delete succeeds shows one toast, "Deleted …" (fails on today's code); the same answered while that delete is unanswered; a failed delete followed by "Job application not found" on another request still leaves for the list

## Comments

- Found in the review of 03 and rerun on `main` after it merged, in a throwaway browser test: both toasts showed when the **Note**'s answer came 0, 50, 150 and 300 ms after the **Job Application**'s, and one at 600 ms. Offered this ticket in the retro after 03, the **User** answered "all".
- The retro only named the answer that arrives after the delete succeeds. That one arriving while the delete is unanswered waits for it too was chosen when writing this ticket, and hasn't been run on today's code.
- Run on today's code while implementing: an answer that arrives while the delete is unanswered took the **User** to the list at once, closing the confirmation. The delays in the first comment gave the same result again (two toasts at 0, 50, 150 and 300 ms, one at 600), and one toast at each of them after the change.
- The required test of a failed delete followed by "Job application not found" passes before the change: it guards what the page already did. The same answer arriving before the delete fails is a test that didn't pass.
- A **User** who goes back while the delete is unanswered and opens the page again before its answer isn't covered by the first criterion as built. A **Note**'s "Job application not found" sends them to the list with the "couldn't find" toast, and "Deleted …" never shows (run in a throwaway browser test; the same before this change). The first page's confirmation, which would leave and show the toast, is gone by then. Asked whether to accept that here and leave it to a ticket for an optimistic delete (`job-applications/14`), the **User** answered "yes, write the ticket and keep 08 as is".
