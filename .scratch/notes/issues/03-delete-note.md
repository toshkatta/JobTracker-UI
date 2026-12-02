# 03: Delete a note

**What to build:** A **User** chooses Delete on a **Note** and the shared confirmation opens, showing the start of that **Note**'s text so they know which one it is, with Cancel focused first. Confirming removes it from the list; cancelling changes nothing. If the **Note** is already gone (deleted elsewhere), they see a short message and an up-to-date list instead of an error. See the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** 01 (See a job application's notes)
**Requires API:** `DELETE /api/job-applications/{id}/notes/{noteId}` (current API)

**Status:** ready-for-agent

- [ ] Each **Note** has a Delete action whose accessible name identifies the **Note**
- [ ] A pure excerpt function (truncate at a word boundary with an ellipsis), unit tested, used in the confirmation
- [ ] The shared confirmation, Cancel focused first; confirming calls the endpoint and invalidates the **Notes** query
- [ ] Reusable "**Note** no longer exists" handling for a 404 on any **Note** mutation: short message, then refetch the **Notes**
- [ ] Route-level browser tests (MSW) cover: excerpt shown; cancel and Escape change nothing; confirm removes the **Note**; a 404 shows the message and refreshes the list
