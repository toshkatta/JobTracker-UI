# 14: Leave for the list the moment a delete is confirmed

**What to build:** A **User** who confirms deleting a **Job Application** lands on their list at once, without it, instead of waiting in the confirmation for the server. "Deleted {position} at {company}" shows once the server has answered, wherever they are by then. If the delete fails, the **Job Application** shows in the list again and a toast says why. See "Delete" and "Cache" in the parent spec, `.scratch/job-applications/spec.md`; deleting a **Note** already works this way (`.scratch/notes/spec.md`, "Deleting").

**Blocked by:** `notes/08` (One toast when you delete a job application yourself)

**Status:** needs-triage

## Rules this changes

- The parent spec's "Cache": "No optimistic updates here, on purpose". Its reasons still hold for create and edit. For delete it says only "delete navigates away anyway", but the **User** can go back to the list before the answer and open the **Job Application** again.
- The parent spec's "Delete": the button loading, the confirmation unable to close, and a failure shown inside it.
- The parent spec's "Testing Decisions", which require tests of both.
- The parent spec's "Shared confirmation" (the half that runs an async action) and "Out of Scope" (optimistic updates), and the notes spec's "Cache", which says optimistic updates don't suit **Job Applications**.
- `docs/ui-behaviour.md`, "Loading": "Confirmations follow the form rule: they can't be closed while their action is running." No confirmation would have a running action anymore.
- `docs/ui-behaviour.md`, "Forms": a forced navigation skips the unsaved-changes guard when "the thing being edited no longer exists". Here the page leaves before the server has said so (question 4).
- `notes/08`'s second criterion: a failed delete shows its message in the confirmation. Its rule that the delete alone decides the toast stays.

## Open questions for the User

1. **A page with one card fewer.** Until the server answers, a full page would show 11 cards rather than 12. Recommended: accept it; the list reloads after the answer and fills up. Page 2 onwards with a single card would be empty until then, and an only **Job Application** would leave no cards and no empty state unless one is chosen.
2. **The count above the list** ("25 job applications"). Recommended: one fewer from the moment of the confirmation, so it agrees with the cards. With a filter on, only when the filter counts it: its **Status** says so today, but the filters of tickets 09 to 13 would each need the server's logic copied, so then only when it is on the loaded page.
3. **Opening it by URL or the back or forward button before the answer.** The server still has it, so its page would load. Recommended: send the **User** to the list without a toast, since the delete's own toast is on its way.
4. **Text in the "New note" box.** Leaving at once drops it, as a successful delete does today, but if the delete then fails the text is lost, where today it is still there. Recommended: accept it; the **User** has just confirmed that all its **Notes** go.
5. **The session ends, or the User logs out, before the answer.** Recommended: no toast about the delete once the session has ended, since it would show on the login page or to another **User**; "Log out" doesn't wait for the delete.
6. **A Note's request finds it gone, then the delete fails.** `notes/08` sends the **User** to the list with the "couldn't find" toast. Recommended: treat the delete as answered with a 404: it stays gone, with that toast instead of the failure's.
7. **The delete succeeds but the list can't reload.** The cached list still holds it. Recommended: keep it hidden until a list that was asked for after the delete arrives.

## Acceptance criteria

- [ ] Confirming closes the confirmation and, once it has closed, goes to the list's default view, replacing the URL and skipping the unsaved-changes guard. The request is sent on confirming, and leaving the page doesn't stop it
- [ ] The **Job Application** is hidden from every list view while its delete is unanswered, whatever reloads the list meanwhile, and never flashes back after a success
- [ ] Success: the success toast "Deleted {position} at {company}", wherever the **User** is; every list query is invalidated, and its detail and **Notes** queries are removed
- [ ] Failures, each as a toast wherever the **User** is: no answer, the error toast "Can't reach the server. Check your connection."; a 404, the info toast "Couldn't find that job application. It may have been deleted." and it stays gone, with the lists invalidated and its queries removed as after a success; anything else, the error toast "Couldn't delete the job application. Try again." After the first and the last, it shows in the list again
- [ ] While the delete is unanswered or once it has succeeded, "Job application not found" on another request about it, such as a **Note**'s late answer, shows no toast and moves the **User** nowhere: one toast in all
- [ ] The answers to the open questions above, each with its test
- [ ] The parent spec ("Cache", "Delete", "Shared confirmation", "Out of Scope", "Testing Decisions"), the notes spec ("Errors", "Cache") and `docs/ui-behaviour.md` ("Forms", "Loading") say the new behaviour, and code only the old one needed is gone, such as `Confirmation`'s `async` action if nothing else uses it
- [ ] Route-level browser tests (MSW) cover: confirming lands on the list without the **Job Application** before the server answers (fails on today's code); a list reload answered meanwhile doesn't bring it back; the success toast, on the list and on another **Job Application**'s page; each failure's toast, and whether it shows again; a **Note** delete answered "Job application not found" before and after the **Job Application**'s own answer shows one toast
- [ ] The Playwright e2e test of deleting a **Job Application** still passes against the real backend

## Comments

- Came out of `notes/08`: a **User** who went back during a delete and opened the **Job Application** again never saw "Deleted …". The **User** asked "don't we use optimistic updates? shouldn't it be removed from the list the moment you confirm the delete?" and, offered this ticket with the open questions named, answered "yes, write the ticket and keep 08 as is".
