# 06: Ask once before leaving or logging out

**What to build:** A **User** who leaves the page, or logs out, with anything unsaved on it is asked "Discard changes?" once, whatever holds the changes. "Keep editing" keeps everything as it was; "Discard" drops everything and goes on. Two things go wrong today. Logging out with a half-written **Note** loses it without asking. And with text in the new-**Note** box and unsaved changes in the edit modal, back asks twice: "Discard" on the first clears the **Note**, and "Keep editing" on the second then stays on the page without it. See user story 18 in the parent spec, `.scratch/notes/spec.md`, and "Forms" in `docs/ui-behaviour.md`.

**Blocked by:** 02 (Add a note)

**Status:** done

- [x] One shared place knows whether anything on the page has unsaved changes; the form modal and the new-**Note** box both report to it through the shared unsaved-changes guard
- [x] Any navigation the guard blocks (back, an in-app link, a programmatic one) asks once. "Keep editing" keeps every form's values, and an open modal open; "Discard" drops them all and lets the navigation go on
- [x] Escape, the close button and Cancel in a form modal still ask about that modal alone, and its "Discard" leaves the new-**Note** box as it was
- [x] "Log out" with unsaved changes asks before the logout request is sent. "Keep editing" sends nothing and stays logged in; "Discard" logs out. With nothing unsaved it logs out without asking, as now
- [x] The text is dropped only by leaving: when the logout request fails or gets no answer, "Couldn't log out. Try again." shows as now, the **User** stays logged in and the **Note** is still in the box
- [x] Forced navigations still skip the question: the session expired or ended in another tab, the **Job Application** is gone, and going to login once the logout has succeeded
- [x] While a form is saving, a navigation is still refused without asking. "Log out" follows the same rule: pressed while a form saves, it does nothing
- [x] `docs/ui-behaviour.md`, "Forms", says that leaving asks once for the whole page, that a modal's own close asks about that modal only, and that "Log out" asks before the session ends
- [x] Route-level browser tests (MSW), all on the detail page, cover: "Log out" with text in the box asks and sends no logout request until "Discard"; "Keep editing" keeps the text; a logout answered with 500, and one with no answer, keep the text; "Log out" with an empty box doesn't ask; "Log out" while a **Note** saves sends no logout request; back with changes in both the box and the edit modal asks once, "Keep editing" keeps both, "Discard" goes back; "Discard" after Escape in the edit modal keeps the box's text. The test "logs out without asking, whatever is in the box" in `addNote.test.tsx` is replaced

## Comments

- Asked in the review of 02 whether "Log out" should ask first when there's a half-written **Note**, the **User** answered "yes". On the double question: "this should be handled but I'm not sure how exactly". Offered one question for the whole page, with a modal's own close asking about that modal only, and logout using the same check, the **User** answered "yes".
- The double question was run in a browser test on 02's code: after "Discard", then "Keep editing", the page stayed, the modal kept its changes and the new-**Note** box was empty.
- "Log out" doing nothing while a form saves is taken from the existing rule for navigations ("refused without asking"), not a separate decision by the **User**.
- Three required tests pass on the code before this ticket too, as they guard behaviour it must keep: "Log out" with an empty box doesn't ask; "Keep editing" after back with changes in both the box and the edit modal keeps both (the first question already blocked the navigation, and only "Discard" led to the second); "Discard" after Escape in the edit modal keeps the box's text.
- Before this ticket, back pressed while the edit modal saved asked about a half-written **Note** behind it, against "while a form is saving, a navigation is still refused without asking". It is now refused; a test covers it.
- The confirmation now belongs to the app, not to the page that is left, so after "Discard" it finishes its closing animation over the next page. `unsavedChanges.test.tsx` checked that it was gone the moment the list showed; it now waits for it to go. A question still open when a forced navigation takes the page goes with it.
- Found in review and run in a throwaway browser test: with text in the box, "Log out", "Discard", then back while the logout request was still unanswered asked "Discard changes?" again, and "Keep editing" there didn't stop the logout, so the **Note** went once it succeeded. The ticket didn't cover leaving during a logout. Asked whether back should be refused without asking until the logout is answered, as while a form saves, the **User** answered "yeah go for it".
