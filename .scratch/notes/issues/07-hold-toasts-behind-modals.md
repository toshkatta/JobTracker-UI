# 07: Hold toasts while a modal is open

**What to build:** A toast raised while a modal is open waits, and shows once the modal has closed, so a **User** never misses one. Today, saving a **Note** and opening Edit before the answer arrives shows "Note added" behind the modal, where it can disappear before it's seen. "Toasts fire only after it closes" is already the rule (`docs/ui-behaviour.md`, "Notifications"), but each caller has to follow it; the shared `notify` module should do it for all of them.

**Blocked by:** 02 (Add a note)

**Status:** ready-for-agent

- [ ] While any shared modal is open, `notify` holds success, info and error toasts; no feature code changes how it calls `notify`
- [ ] Held toasts show, in the order they were raised, once no modal is open and the last one's closing animation has finished. With stacked modals (a discard confirmation over a form), closing the top one releases nothing
- [ ] A modal that goes with its page, such as when the session ends or the **Job Application** is gone, counts as closed, so the toast explaining the redirect still shows
- [ ] A held toast's 5 seconds start when it shows, not when it was raised
- [ ] With no modal open, a toast shows at once, as now
- [ ] `docs/ui-behaviour.md`, "Notifications", says `notify` holds the toasts
- [ ] Route-level browser tests (MSW) cover: a **Note** saved while the edit modal is open shows "Note added" only after the modal closes; the same with the discard confirmation opened and closed on top of the modal first; the session ending in another tab while the edit modal is open still shows its toast on the login page

## Comments

- Asked in the review of 02 what to do about toasts behind a modal, the **User** answered "this should be handled but I'm not sure how exactly". Offered holding them in `notify` until the last modal closes, the **User** answered "yes".
- The case was run in a browser test on 02's code: "Note added" was on the page while the edit modal was still open.
- Comes before 03 and 04, whose answers (a deleted **Note**, a failed toggle) can also arrive while a modal is open.
