# 09: Keep the keyboard's place after deleting a note

**What to build:** A **User** who deletes a **Note** with the keyboard carries on from the **Notes** section. Today the **Note**'s Delete button is gone when the confirmation closes, so nothing has focus and the next Tab goes to the toast. See "Modals" in `docs/ui-behaviour.md`, and user story 31 in the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** 03 (Delete a note), 05 (Edit a note in a modal)

**Status:** done

- [x] Once the confirmation has closed on "Delete", focus is on the "Notes" heading, also when that was the last **Note**; the next Tab goes to the first control after it
- [x] The heading can take focus from code only: Tab never stops on it
- [x] When the delete fails and the **Note** shows again, focus stays where the **User** has it
- [x] Focus goes to the "Notes" heading too when saving an edit finds the **Note** deleted elsewhere, once the edit modal has closed
- [x] Cancel, Escape and the close button still return focus to the **Note**'s Delete button
- [x] Route-level browser tests (MSW) cover: focus on the heading after a delete confirmed with the keyboard, with **Notes** left and with none (fails on today's code); the next Tab; a failed delete; focus back on the button after Cancel; focus on the heading after an edit gets "Note not found"

## Comments

- Found in the review of 03 and run in a throwaway browser test: after Enter on "Delete", focus was on the page's body, and Tab went to the toast.
- Offered the "Notes" heading as the place focus goes, in the retro after 03, the **User** answered "all". `docs/ui-behaviour.md` got the rule with this ticket. From reading the code, no other modal loses its button while its page stays: creating and deleting a **Job Application** both leave the page.
- The edit modal (05) can lose its button while its page stays: when the **Note** was deleted elsewhere, its card goes once the save finds out. Asked where to build the focus for it, the **User** chose "Add it to notes/09".
- The ticket leaves open what happens when the **User** has already moved focus before the modal finishes closing; chose to leave it where they put it. The heading also takes focus without scrolling the page, as the browser does when it returns focus to an opener.
