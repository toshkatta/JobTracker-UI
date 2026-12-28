# 14: Leave for the list the moment a delete is confirmed

**What to build:** A **User** who confirms deleting a **Job Application** lands on their list at once, without it, instead of waiting in the confirmation for the server. "Deleted {position} at {company}" shows once the server has answered, wherever they are by then. If the delete fails, the **Job Application** shows in the list again and a toast says which one couldn't be deleted. See "Delete" and "Cache" in the parent spec, `.scratch/job-applications/spec.md`; deleting a **Note** already works much like this (`.scratch/notes/spec.md`, "Deleting").

**Blocked by:** `notes/08` (One toast when you delete a job application yourself)

**Status:** done

## Rules this changes

- The parent spec's "Cache": "No optimistic updates here, on purpose". Its reasons still hold for create and edit. For delete it says only "delete navigates away anyway", but the **User** can go back to the list before the answer and open the **Job Application** again.
- The parent spec's "Delete": the button loading, the confirmation unable to close, and a failure shown inside it.
- The parent spec's "Not found": opening the **Job Application** while its delete is unanswered goes to the list with no toast.
- The parent spec's "After mutations": "Deleted …" shows once its modal has closed. It now waits for the server too.
- The parent spec's "States": "Buttons that send requests (save, delete, retry) use the shared `Button` with `isLoading`". The delete button no longer loads.
- The parent spec's "Testing Decisions", which require tests of the old behaviour.
- The parent spec's "Shared confirmation" (the half that runs an async action) and "Out of Scope" (optimistic updates), and the notes spec's "Cache", which says optimistic updates don't suit **Job Applications**.
- The design spec's "Confirmation" (`.scratch/design/spec.md`): "A failure shows as an error message above the buttons." No confirmation has a failure to show anymore.
- `docs/ui-behaviour.md`, "Loading": "Confirmations follow the form rule: they can't be closed while their action is running." No confirmation has a running action anymore.
- `docs/ui-behaviour.md`, "Forms": a forced navigation skips the unsaved-changes guard when "the thing being edited no longer exists". Here the page leaves before the server has said so.
- `docs/ui-behaviour.md`, "Notifications":
  - A request that gets no answer says "Can't reach the server. Check your connection." This delete's toast names what failed instead, because the **User** has moved on. Its example of a failed action, "Couldn't delete the job application. Try again.", is no longer what this delete says.
  - "Success: after every create, edit or delete" gets an exception: no toast once the session has ended.
  - The redirect without a toast joins the silent corrections.
  - "Error toasts stay until dismissed", and a toast held behind a modal shows once the modal has gone: neither outlives the session anymore, for any toast in the app. The auth spec's "Ending a session" (`.scratch/auth/spec.md`) doesn't mention toasts from before the end.
- `notes/08`'s second criterion: a failed delete shows its message in the confirmation. Its rule that the delete alone decides the toast stays.
- `notes/08`'s third criterion: "Job application not found" on another request, answered while the delete was unanswered, no longer sends the **User** to the list once the delete has failed. They are on the list already, and it reloads.

## Decisions

1. **The list acts as if it is gone** while its delete is unanswered. A full page shows 11 cards until the reload. With no cards left it shows the empty state, or "None of your job applications match these filters." with a filter on. A page that no longer exists moves to the last one that does. If the delete fails, the card comes back.
2. **The count above the list**, and the number of pages, leave it out only when the loaded page holds it. The count can't go one too low when the list reloads between the server's delete and its answer, and no filter logic is copied. Accepted: after deleting one from page 3, page 1 shows the old count until the reload.
3. **Going back to its page**, with the browser's back or forward button. Before the answer: to the list, with no toast, since the delete's own is coming. After a success: to the list with "Couldn't find that job application. It may have been deleted.", as for any missing one.
4. **Text in the "New note" box** goes when the page is left, and is lost even if the delete then fails. Accepted: the **User** has just confirmed that all its **Notes** go.
5. **The session ends before the answer**, however it ends: no toast about the delete, not even after someone logs in again. "Log out" doesn't wait for the delete.
6. **Another request finds it gone, then the delete fails**: the delete's failure toast shows, and the lists reload after every answer, so they show what the server has. Accepted: the toast can say the delete failed when it had worked and only its answer was lost.
7. **The failure toasts name it**, because the confirmation that gave the context has gone and several deletes can be unanswered at once.
8. **Reloading or closing the tab before the answer**: no prompt. The browser may drop the request, and nothing then says so. Accepted: the wait is normally short. A reloaded app doesn't know about the delete, so it shows whatever the server answers.
9. **The delete succeeds but the list can't reload**: it stays gone, because it is taken off the cached lists before they reload, and off the count of each cached page that held it.
10. **Toasts from before the session ended**, on screen or held behind a modal, go when it ends, whatever they are about. Only the one about the session itself shows. Accepted: an unread failure goes too; the list shows what the server has at the next login.
11. **A login in another tab before the answer.** The same **User**: the session carries on, and the toast shows. Someone else, or a **User** the app can't confirm: no toast. An answer that arrives while the app is still asking who logged in waits for that.
12. **Logging out and back in before the answer.** The **Job Application** can show again until a reload finds it gone, with no toast. Accepted, as for a page reload.
13. **Pressing "Delete" again while the confirmation closes** does nothing: one confirmation sends one request. The shared `Confirmation` sees to it, so deleting a **Note** gets it too.

## Acceptance criteria

- [x] Confirming sends the request and closes the confirmation. Until it has closed, pressing its "Delete" or the page's again sends nothing and doesn't keep the **User** on the page; the same holds for a **Note**'s confirmation, one request each. Once that has closed, the **User** goes to the list's default view, replacing the URL and skipping the unsaved-changes guard. A **User** who has left the page before then stays where they went. Leaving the page doesn't stop the request
- [x] The **Job Application** is hidden from every list view while its delete is unanswered, whatever reloads the list meanwhile, and never flashes back after a success, also when the list can't reload. Several deletes can be unanswered at once
- [x] While it is hidden, a loaded page that holds it shows one fewer in the count and works out its number of pages from that; a page that doesn't hold it keeps the server's numbers. With no cards left, the view shows its empty or filtered-empty state, and a page past the new last one moves to the last, replacing the URL
- [x] Success, or a 404: it is taken off every cached list, a page that held it counting one fewer and working out its number of pages from that, and a list request sent before the answer can't bring it back. Every list query is invalidated, and its detail and **Notes** queries are removed. Success shows the success toast "Deleted {position} at {company}"; a 404 shows the info toast "Couldn't find that job application. It may have been deleted."
- [x] Any other failure: it shows in the list again, and every list query is invalidated. No answer shows the error toast "Couldn't delete {position} at {company}. Check your connection."; anything else shows "Couldn't delete {position} at {company}. Try again."
- [x] Each of these toasts shows wherever the **User** is, once no modal is open. None shows once the session the delete was confirmed in has ended: by "Log out", by expiring (the delete's own 401 included), by a logout in another tab, or by a login there of another **User** or one the app can't confirm. After the same **User**'s login in another tab it still shows. An answer that arrives before the app knows who logged in shows its toast, or none, once it does
- [x] When a session ends, in any of those ways, every toast on screen or held behind a modal goes, for the whole app; the toast about the session itself ("Your session expired. Log in again.", "You were logged out in another tab.", "You logged in as {email} in another tab.") still shows. A failed "Log out" ends nothing and clears nothing
- [x] "Job application not found" on another request from the page the delete was confirmed on, such as a **Note**'s late answer, shows no toast and moves the **User** nowhere, whatever the delete's own answer: one toast in all
- [x] Back or forward to its page while the delete is unanswered goes to the list's default view, replacing the URL, with no toast. After a success it does the same with the "couldn't find" toast. After a failure the page opens as usual
- [x] The parent spec ("After mutations", "Cache", "Delete", "Not found", "States", "Shared confirmation", "Out of Scope", "Testing Decisions"), the design spec ("Confirmation"), the auth spec ("Ending a session"), the notes spec ("Errors", "Cache") and `docs/ui-behaviour.md` ("Forms", "Notifications", "Loading") say the new behaviour. The new toast rules there name the **Note** actions as still to follow, in `notes/11`. Code only the old behaviour needed is gone, `Confirmation`'s `async` action included
- [x] Route-level browser tests (MSW) cover:
  - confirming lands on the list without the **Job Application** before the server answers (fails on today's code), also with text in the "New note" box, without asking
  - a list reload answered meanwhile doesn't bring it back, and neither does one that fails after the success, nor the first list request, sent before the delete was answered and answered after its success (the detail page opened by its URL, so no list is cached)
  - deleting the only one, with the reload failing after the success, still shows the empty state
  - the count and the cards with it on the loaded page, and the count with it on another page
  - deleting the only one shows the empty state; deleting the only match, then going back to the filtered list, shows the filtered-empty state; deleting the only one on page 2, then going back to that page, lands on page 1. In each, the answer is held
  - the success toast, on the list and on another **Job Application**'s page
  - the toast for a 404, a 500 and no answer, whether it shows in the list again, and that the lists are asked for again
  - two unanswered deletes, one failing: only that one comes back, and its toast names it
  - a **Note** delete answered "Job application not found" before and after the **Job Application**'s own answer shows one toast, with the own answer a success and a failure
  - going back to its page before the answer, after a success and after a failure. To get there: open it from the list, press "Back to the list", open it again, delete it, then go back twice
  - going back while the confirmation is still closing: the **User** stays where they went
  - logging out before the answer: no toast on the login page, for a success and a failure; the session expiring on the delete's own request shows only "Your session expired. Log in again."; a logout, and another **User**'s login, in another tab before the answer: no toast about the delete (`src/test/otherTab.ts` plays the other tab)
  - the same **User**'s login in another tab before the answer: the toast shows; an answer that arrives while the current-**User** request is held: the toast shows only once that is answered with the same **User**, and never with another or a failure
  - a failed delete's toast on screen goes on "Log out"; one held behind the "New job application" modal never shows after a logout in another tab, whose own toast does
  - pressing "Delete" twice while the closing is held (`holdClosing`) sends one request and shows one toast, for a **Job Application** and for a **Note** (the **Note**'s fails on today's code)
- [x] The Playwright e2e test of deleting a **Job Application** still passes against the real backend

## Comments

- Came out of `notes/08`: a **User** who went back during a delete and opened the **Job Application** again never saw "Deleted …". The **User** asked "don't we use optimistic updates? shouldn't it be removed from the list the moment you confirm the delete?" and, offered this ticket with the open questions named, answered "yes, write the ticket and keep 08 as is".
- The open questions were settled with the **User** in a grilling session on 2026-12-28. Offered a recommendation for each of decisions 1 to 8, they answered "go with your recommendations". Decision 9 was presented as following from how deleting a **Note** already works, and the **User** confirmed the whole with "yes, update ticket 14 and write the Notes ticket".
- Some of the ticket's earlier recommendations changed there: the count (it was one fewer at once whenever no filter is on), a last page left empty (it stayed empty until the answer), a list that can't reload (it was kept hidden until a later list arrived), a **Note**'s 404 before a failed delete (it was treated as the delete's own 404), and the failure texts (they didn't name the **Job Application**).
- Decisions 10 to 13 came from the review of this ticket. Offered a recommendation for each, the **User** answered "go with your recommendations".
- Run on `2da7717` in a throwaway browser test, with a **Note**'s delete: the no-answer toast stayed on the login page after "Log out"; "Note deleted", held behind the edit modal, showed there after a logout in another tab; a second press 60 ms after the first sent two requests and showed "Note deleted" twice. Decision 12's case was read from the code, not run.
- The same two toast rules for deleting and flagging a **Note** are `notes/11`.
- Accepted: the two criteria about a session ending aren't met in one case, run in a throwaway browser test on `main` (`041544a`) and on this branch (`f354f84`): the same **User** logs in in another tab, and another **User** logs in there while this tab is still asking who the first login was. The second login joins the request already under way, so this tab never asks who the other **User** is, keeps showing the first one's email, and doesn't end the session. Asked whether to write an `auth` ticket, accept this case here and mark this ticket done, the **User** answered "yes, write the auth ticket and open the PR". It is `auth/12`.
- The review found two bugs, each now with a test that failed before its fix: with a trailing slash or capitals in the URL's id, confirming left the **User** on the page; and the deleted one showed again among the dimmed cards while another view of the list loaded.
- `addNote.test.tsx` required "Note added", held behind a modal, to show after a logout in another tab, which decision 10 rules out. It checks the order of held messages with two **Note** toasts instead.
- Found after the pull request was opened: when the session expired while the tab was still asking who had logged in in another one, "Your session expired. Log in again." went as soon as it showed, because the unanswered check counted as another **User**'s login. On `main` it stayed. The end of the session now wins, as the **User** chose for `auth/12` ("go with your recommendations for auth/12").
