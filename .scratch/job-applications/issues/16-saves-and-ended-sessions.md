# 16: No toast about a save once its session has ended

**What to build:** When a session ends just after a save is answered, nothing about that save shows afterwards: no toast, and no trip to its **Job Application**. `notes/11` did this for adding, flagging and deleting a **Note**. This covers the rest: creating and editing a **Job Application**, editing a **Note**, leaving a **Job Application** that is gone, and a failed "Log out". See "After mutations" and "Not found" in the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** nothing

**Status:** done

## What happens today

Run in throwaway browser tests on `4c71e17` (`main`). When the session ends before the save is answered, every case run is right. These are not:

**The session ends while the modal animates out**, 60 to 120 ms after the answer:

| Answer                        | Logout in another tab, expiry, or a "Log out" pressed before the modal opened | Another **User** logs in in another tab                              |
| ----------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Job Application** edited    | "Saved changes to …" on the login page                                        | the same toast on the other **User**'s home page                     |
| **Job Application** created   | "Added …" on the login page                                                   | opens the first **User**'s **Job Application**, with "Added …"       |
| **Note** edited               | "Note saved" on the login page                                                | not run                                                              |
| edit finds it gone            | "Couldn't find that job application. …" on the login page (logout only)       | the same toast on the other **User**'s home page                     |
| edit finds the **Note** gone  | "That note no longer exists." on the login page (logout only)                 | not run                                                              |

**Outside the modals:**

- The session ends while the page of a **Job Application** just created is loading: "Added …" shows on the login page, or on the other **User**'s home page.
- A new **Note** finds the **Job Application** gone, and a logout in another tab comes as the page starts to leave for the list: "Couldn't find that job application. It may have been deleted." stays on the login page.
- "Log out" is unanswered, another tab logs out, and then this tab's logout gets no answer: "Couldn't log out. Try again." shows on the login page.
- A toast raised less than about 4 ms before the session ends can stay, whatever raised it: 7 of 10 dismissed right after they were raised stayed, 5 of 10 after 1 ms, none from 4 ms on. Sonner 2.0.8 adds a toast in a timer and takes it off in an animation frame, which can come first.

**While the tab doesn't yet know who logged in in another tab**, the toast about an edit, or about a **Job Application** or **Note** that is gone, shows at once. It goes when that turns out to be another **User**.

## Rules this changes

- `docs/ui-behaviour.md`, "Notifications": waiting until the tab knows who logged in covers deletes, and **Notes** added or flagged. Decision 2 widens it.
- `docs/ui-behaviour.md`, "Modals": a save's form "stays open until the server answers". Decision 5 adds to it.
- The parent spec's "After mutations" and "Not found", and the notes spec's "Editing" and "Toasts and sessions": they don't mention a session that ended. Decision 6 also adds an exception to "After mutations", where a create always opens the new **Job Application**'s page.

The rest keeps a rule already written, in "Notifications": every toast goes when a session ends, because "the next **User** must not see what this one did".

## Decisions

1. **What follows a save is dropped once its session has ended**, however it ended: its toast, opening the new **Job Application**, and leaving for the list. The **User** sees only what the end of the session says.
2. **After a login in another tab it waits** until the tab knows who logged in, as `notes/11` decided for **Notes**. The same **User**: it goes on. Another **User**, or the tab can't find out: it is dropped.
3. **A toast raised just before the session ends goes too**, whatever raised it.
4. **"Edit" and "New job application" work as soon as their modal has closed**, also while the tab is still finding out who logged in. Once the new **Job Application**'s page is opening, "New job application" does nothing, as today: a form opened then would go with the list, and what was typed in it too.
5. **When a save has gone through, or found its record gone, while the tab doesn't yet know who logged in, its modal stays open, still loading**, until the tab knows. It then closes as after any save. Until then it can't be closed, as while any form saves. A save that failed, or got no answer, shows its error at once, as today.
6. **When "New job application" is open again by the time the first one's page would open, the tab stays where it is.** "Added …" shows once that form has closed, and the first one's page doesn't open. With decision 5 this takes a login in another tab in the moment the first modal closes. If the second form is saved, its own page opens as after any save.
7. **When a request of the page itself finds the Job Application gone while the tab doesn't know who logged in, the page leaves for the list at once and only the toast waits.** These are its detail and its **Notes**, asked again when the **User** comes back to the tab. Opening a gone one from the list keeps today's behaviour: the toast shows at once, and goes if it was another **User**.

## Failure outcomes

"Dropped" is decision 1, and "waits" is decision 2. "Form" is what every saving form does today: it can't be closed or submitted again, and "Log out" does nothing (`docs/ui-behaviour.md`, "Forms"); not run again here. The columns about sessions cover a session that ends before the answer, while the modal closes, and while the next page loads.

| Request | No answer | Each status that matters | **User** leaves, presses again, or uses another control | "Log out" | Session expires | Logout in another tab | Same **User** logs in in another tab | Another **User** logs in in another tab | Toasts already on screen: which go, and when |
| ------- | --------- | ------------------------ | ------------------------------------------------------- | --------- | --------------- | --------------------- | ------------------------------------ | --------------------------------------- | -------------------------------------------- |
| `POST /api/job-applications` | as today: the modal stays, with "Can't reach the server. Check your connection." | 201: opens it, "Added …". 400, 5xx: as today, in the modal | Form | only when pressed before the modal opened: dropped | dropped; login page, "Your session expired. Log in again." | dropped; login page, "You were logged out in another tab." | waits, then goes on; the modal stays open meanwhile (decision 5). With a second form open, only the toast follows (decision 6) | dropped; home, "You logged in as … in another tab." When the tab can't find out: home, or the app's error screen, no toast | all go when the session ends, one raised just before it too |
| `PUT /api/job-applications/{id}` | as for `POST` | 200: "Saved changes to …". 404: leaves for the list with its toast. 400, 5xx: as today, in the modal | Form | as for `POST` | as for `POST` | as for `POST` | as for `POST` | as for `POST` | as for `POST` |
| `PUT` a **Note**, from its modal | as for `POST` | 200: "Note saved". 404: "That note no longer exists.", or leaves for the list when the **Job Application** is gone. 400, 5xx: as today, in the modal | Form | as for `POST` | as for `POST` | as for `POST` | as for `POST` | as for `POST` | as for `POST` |
| `POST` a **Note** | as today (`notes/11`) | 404 for the **Job Application**: leaves for the list with its toast, dropped also when the session ends while the page leaves. The rest as today | as today | as today, and dropped while the page leaves | as today, and dropped while the page leaves | as today, and dropped while the page leaves | as today: waits | as today, and dropped while the page leaves | as for `POST` |
| `GET` the detail or its **Notes**, asked again by the page | as today | 404: leaves for the list, at once. The rest as today | as today | its toast is dropped, also while the page leaves | its toast is dropped, also while the page leaves | its toast is dropped, also while the page leaves | leaves at once, its toast waits (decision 7) | its toast is dropped, also while the page leaves | as for `POST` |
| `POST /api/auth/web/logout` | as today: "Couldn't log out. Try again.", but dropped when the session has ended meanwhile | as today | as today | can't happen: this is that request | can't happen meanwhile: a refresh waits for the logout (`.scratch/auth/spec.md`, "Single refresh across requests and tabs") | dropped; login page, "You were logged out in another tab." | not run; decision 2 | not run; decision 2 | as for `POST` |

## Tried

A trial version that does what decisions 1 to 5 and 7 say. Every case above that is wrong today ended as decided on it. So did 10 dismissals at each of 0, 1, 4, 10, 30 and 60 ms.

The trial also let "New job application" work while the new page was opening. The second form showed for about 300 ms and then went with what was typed in it, without asking. That is why decision 4 keeps today's behaviour there.

Decision 6 is untried: the trial opened the first page regardless. An unchanged second form went. With something typed, "Discard changes?" asked, and after "Keep editing" the first page never opened and "Added …" showed only at the next page change. While the second was being saved, nothing happened until it was saved; then its page opened with both toasts.

The existing tests for creating, editing and logging out passed on it. In one of its two runs of `editNote.test.tsx`, "saves on Ctrl+Enter, and adds a line on Enter" saw the toast "Note saved" before its own save was recorded; the test passed in the other run and on its own. The trial takes toasts off in a timer, so one from the test before it may have been left: the clean-up in `src/test/setupBrowser.ts` has to wait for it. That is a guess, to settle before the pull request opens.

## Acceptance criteria

- [x] Once a session has ended, by "Log out", expiry, or a logout or another **User**'s login in another tab, no toast about a save made in it shows, and the tab neither opens that **Job Application** nor leaves for the list because of it. This also holds when the session ends while the modal closes or the next page loads
- [x] The same holds for the toast about a **Job Application** found gone by a request on its page, and for "Couldn't log out. Try again."
- [x] After a login in another tab, what follows a save comes once the tab knows it was the same **User**, and never when it was another one or the tab can't find out. Meanwhile a modal whose save has gone through, or found its record gone, stays open and loading, one whose save failed shows its error, and a page that found its **Job Application** gone has already left for the list
- [x] "Edit" and "New job application" open their modal as soon as the last one has closed, also while the tab is finding out who logged in. While a new **Job Application**'s page is opening, "New job application" doesn't open a form
- [x] A second "New job application" form, unchanged, filled in or being saved, isn't closed or asked about when the first save goes on. "Added …" for the first shows once the form has closed
- [x] A toast raised right before a session ends isn't on screen afterwards, and the tests' clean-up leaves no toast for the next test
- [x] The rules and specs under "Rules this changes" say so
- [x] Route-level browser tests (MSW), with `renderWithHeldChecks`. Unless noted, each fails on today's code:
  - the session ends while the modal closes, held there with `holdClosing`. By a logout in another tab: a **Job Application** edited, created, and found gone by its edit; a **Note** edited, and found gone. By another **User**'s login: a **Job Application** edited and created. By "Log out" pressed before the modal opened: one edited. By expiry: one edited, where `switchBackToTab()` makes the page ask for its detail again, answered with a 401 and a refused refresh
  - a **Job Application** created, with its detail held, and a logout in another tab before it is answered
  - a new **Note**, and the page's **Notes** asked again with `switchBackToTab()`, that find the **Job Application** gone. For the **Note**, the logout comes as the page starts to leave. For the **Notes**, with a login check held, the page has left for the list before the check is answered, and the toast comes after
  - a login in another tab that turns out to be the same **User**, for each modal, with the login before the save is answered: the modal is still open and loading while the check is held, and closes with its toast once it is answered. One save that fails with a 500 meanwhile: its error shows at once (passes on today's code). One whose check fails with a 500: no toast. With the login coming while the modal closes and its check held, "Edit" opens again (passes on today's code) and so does "New job application"
  - "New job application" pressed while the new **Job Application**'s detail is held: no form opens (passes on today's code)
  - "New job application" opened again while the check is held, then the same **User**: unchanged, with something typed, and being saved. The form stays, and the first toast shows once it has closed
  - "Log out" that gets no answer after a logout in another tab
  - "Note saved" raised and the session ended in the same moment, repeated often enough that today's code fails every time

## Comments

- Found while running a gap that #137 (`notes/11`) had named only from reading the code. It named the page leaving for the list; run, the closing modals had the same gap.
- The ticket's review found the page of a new **Job Application** loading, the failed "Log out", the login check that fails, and the two buttons that did nothing on the first trial versions. Each was then run, and is above.
- Decisions 5 to 7 were open questions, each with this recommendation. Asked "Are you happy with my recommendation on all three?", the **User** answered "yes".
- The review of the answers asked what "New job application" does while the new page opens. Run, it showed that decision 4, as first written, would lose a half-filled form, so it now keeps today's behaviour there.
- Compared with the written rules before coding: no conflicts beyond "Rules this changes". Opened: `docs/ui-behaviour.md` (Modals, Forms, Notifications, Loading), `CODING_STANDARDS.md` (all), the parent spec (Implementation and Testing Decisions), the notes spec (the same), the auth spec ("Single refresh across requests and tabs", "Ending a session"), the design spec (its lines on modals, toasts, buttons and loading), ADR 0001 to 0004 (0001 and 0002 apply) and the glossary.
- The test that failed once on the trial version: a save still waiting for a login check goes on when the clean-up resets the session, and raised its toast after the clean-up had dismissed them all. Sonner then replays it to the next test. Seen again while building, and the clean-up now lets it finish first. Separately, a dismissal that only happens in a timer would leave a toast to be replayed too, so toasts are dismissed at once and again in a timer.
- "Note saved" and the end of the session aren't repeated, though the criterion says so: `delayTimers` makes Sonner's timer late, so today's code fails every time on one try. The **User** agreed to the late timer instead of repeating the test (2026-12-29).
