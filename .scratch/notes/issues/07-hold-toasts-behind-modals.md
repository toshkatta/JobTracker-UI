# 07: Hold toasts while a modal is open

**What to build:** A toast raised while a modal is open waits, and shows once the modal has closed, so a **User** never misses one. Today, saving a **Note** and opening Edit before the answer arrives shows "Note added" behind the modal, where it can disappear before it's seen. "Toasts fire only after it closes" is already the rule (`docs/ui-behaviour.md`, "Notifications"), but each caller has to follow it; the shared `notify` module should do it for all of them.

**Blocked by:** 02 (Add a note)

**Status:** done

- [x] While any shared modal is open, `notify` holds success, info and error toasts; no feature code changes how it calls `notify`
- [x] Held toasts show, in the order they were raised, once no modal is open and the last one's closing animation has finished. With stacked modals (a discard confirmation over a form), closing the top one releases nothing
- [x] A modal that goes with its page, such as when the session ends or the **Job Application** is gone, counts as closed, so the toast explaining the redirect still shows
- [x] A held toast's 5 seconds start when it shows, not when it was raised
- [x] With no modal open, a toast shows at once, as now
- [x] `docs/ui-behaviour.md`, "Notifications", says `notify` holds the toasts
- [x] Route-level browser tests (MSW) cover: a **Note** saved while the edit modal is open shows "Note added" only after the modal closes; the same with the discard confirmation opened and closed on top of the modal first; the session ending in another tab while the edit modal is open still shows its toast on the login page
- [x] When another **User** logs in in another tab, an open modal and its half-filled form go without asking, the toast saying so shows, and the list on screen is the new **User**'s, never the previous one's

## Comments

- Asked in the review of 02 what to do about toasts behind a modal, the **User** answered "this should be handled but I'm not sure how exactly". Offered holding them in `notify` until the last modal closes, the **User** answered "yes".
- The case was run in a browser test on 02's code: "Note added" was on the page while the edit modal was still open.
- Comes before 03 and 04, whose answers (a deleted **Note**, a failed toggle) can also arrive while a modal is open.
- The required test of the session ending while the edit modal is open passes on the code before this ticket too: with nothing held, the toast was already on the login page. It guards the new holding: it fails when a modal that goes with its page never lets go of the held toasts.
- Found in review and run in a browser test: when another **User** logs in in another tab while the create modal is open on the list, the app is already on `/`, so the modal stays open and "You logged in as … in another tab." shows only once it is closed. The half-filled form stayed open under the new **User**'s session too. Offered a ticket for closing it, the **User** answered "can you add it to the current pr?", so it is fixed here: another **User**'s login gives every page a fresh start. The test for it also showed the previous **User**'s list staying on screen when the app was already on `/`; that is fixed with it.
