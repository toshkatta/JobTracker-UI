# UI behaviour

App-wide rules for every modal, form, toast, loading state and route. Build each once in the shared UI and reuse it; don't reimplement per feature.

## Modals and forms

### Modals

- Built on the native `<dialog>` element, opened modally.
- Animations are plain CSS. Introduce an animation library only if plain CSS gets too complicated.
- Opening zooms in and fades in; closing zooms out and fades out. The backdrop darkens slightly and blurs, animated in and out with the modal. With `prefers-reduced-motion`, use a plain fade with no zoom.
- A press in a modal that changes the page behind it, such as a filter's Apply, changes it at once, while the modal closes. A save is different: its form stays open until the server answers ("Forms"), and, after a login in another tab, until the tab knows whether it was the same **User** (`job-applications/16`). When the change's animation would be drawn over the modal, the animation goes, not the speed. This holds for every filter change while a `Modal` or `Drawer` is open or still animating out, and one that opens while a filter change is animating ends the animation (`job-applications/15`). A create or delete that then opens another page waits until its modal has closed, because leaving would cut the closing short. In `job-applications/10` Apply waited, and the **User** found the pause "a little weird because removing the filter works faster than adding it".
- While a modal is open, the page behind it can't scroll, can't be clicked and can't receive focus. Locking scroll must not shift the layout.
- Focus moves into the modal when it opens (the first field, or the safest button in a confirmation) and returns to the element that opened it when it closes. When that element is gone, as a deleted **Note**'s button is, focus goes to the heading of the section it was in, so the next Tab carries on from there.
- Escape and the close button mean "try to close", and so does a form's Cancel button: the modal closes, unless it holds a form with unsaved changes, in which case the discard confirmation opens on top. Clicking the backdrop does nothing.
- The header's menu drawer, on narrow screens, is a modal with four differences. It slides in from the right and out again instead of zooming (still a plain fade with `prefers-reduced-motion`). Clicking the backdrop closes it, because it holds no form whose input could be lost. Any page change closes it, because the header, and so the drawer, stays mounted between pages, except a search that goes out on its own after a pause in typing: the **User** didn't ask to go anywhere (`job-applications/15`). When widening the window closes it, focus goes to the home link: "Open menu" is hidden by then, and the header has no heading to take it (`app-shell/04`).
- Modals can stack (a discard confirmation over a form modal). Escape acts on the topmost one only.
- Popups opened inside a modal (a select's list, a tooltip, the date picker) render inside its `<dialog>`, because one outside would sit behind the backdrop and be inert. They are positioned against the window (fixed), not the dialog: the dialog, or the fields of a form modal, scrolls and clips what it holds, so a popup positioned inside scrolls it sideways while it opens and gets cut short or flipped to fit (found in `job-applications/04`). Escape closes the topmost popup only, not the modal under it.
- A modal's open state lives in the component that opens it, never in the URL: a create or edit form or the filters modal is an action, not a place worth a link, and a reload starts without it. The browser's back button leaves the page under the modal, through the unsaved-changes guard; on Android the back gesture is a close request, so it closes the modal like Escape. The **User** decided this in `job-applications/05`: "drop it entirely and update the docs and tickets".
- The list's filters modal holds a draft of filters, not data: it closes without the discard confirmation, however it is closed, as the multi-select filter's popover does (decided while planning `job-applications/10`). Back or forward to another view of the list closes it too, since its fields came from the view before.
- On narrow screens, form modals fill the screen.

### Forms

- Enter submits the form from any single-line field: validation runs first, and data is sent only if everything is valid. In a multi-line field Enter inserts a new line and Ctrl/Cmd+Enter submits. A select isn't a single-line field: Enter opens its list and picks an option.
- A new or changed field is tried every way a **User** can fill it: picking, typing, clearing, Enter and leaving it, and fields that limit each other in both orders. Each outcome the ticket doesn't settle gets a test, or a question for the **User**. In `design/09` every test filled "From" before "To", and the **User** found that filling "To" first allowed a reversed range. A field with a popup is also tried with a press on each kind of part the popup has, its plain text included, and then Escape: a press that drops the focus sends that Escape to the modal. In `job-applications/25` pressing the month's name in the calendar, then Escape, closed the whole form, and had done so unnoticed.
- On a failed validation, focus moves to the first invalid field and its error is announced.
- Every error message ends with a full stop, "Must be at least the minimum." included, and a ticket quotes it with its full stop (`job-applications/12`).
- A form error is read out once, when it appears. A part that changes while it shows, such as a countdown, sits in an `aria-live="off"` span, so the change isn't read out again on every tick but can still be read on demand.
- While submitting, the submit button is disabled and shows progress, and the form can't be closed: a navigation, such as the back button, is refused without asking, and "Log out" does nothing.
- A form that creates or edits data has unsaved changes when its values differ from the ones it opened with (typing and then undoing doesn't count). Leaving it with unsaved changes asks first, by any route: Escape, close button, back button, an in-app link, or a programmatic navigation. The in-app cases show the discard confirmation ("Discard changes?" with "Keep editing" and "Discard"). "Discard" closes the form and lets the navigation go on, so a form also closes when the navigation stays on its page, as back from a filtered list to the list does. Reloading or closing the tab uses the browser's own prompt.
- Leaving the page asks once for the whole page, whatever holds the changes: "Keep editing" keeps every form as it was, and "Discard" drops them all. A modal's own close (Escape, the close button, Cancel) asks about that modal only, and its "Discard" leaves the rest of the page alone.
- "Log out" with unsaved changes asks the same question before the session ends, so "Keep editing" sends nothing. "Discard" sends the logout, and the changes go only with the page: when the logout fails, they are still there. Until it is answered, a navigation that would lose them is refused without asking.
- Login and register forms don't have the unsaved-changes guard.
- Forced navigations skip the unsaved-changes guard: the session ended (going to login once a logout has succeeded included), another **User** logged in in another tab, the thing being edited no longer exists, or the **User** has just confirmed deleting it. The changes can't be saved anyway; those on something being deleted are lost even if the delete then fails.

## Notifications and loading

### Notifications

- Toasts come from Sonner, mounted once at the app root and wrapped by the shared `notify` module (`notify.success`, `notify.info`, `notify.error`).
- Position: top centre, with some space from the top edge of the screen. At most 3 are visible at a time. Each has a close button and can be swiped away. With `prefers-reduced-motion` they fade instead of sliding.
- Success and info toasts disappear after about 5 seconds, paused while hovered or focused. Error toasts stay until dismissed, or until the session ends.
- When a session ends, however it ends, every toast goes, on screen or held behind a modal, except the one about the session itself: the next **User** must not see what this one did (`job-applications/14`). For the same reason, the answer to anything a **User** saved, flagged, deleted or found gone in a session that has ended shows no toast and opens no page, also when the session ends while the modal closes or the next page loads (`notes/11`, `job-applications/16`). After a login in another tab, both wait until the tab knows whether it was the same **User**. The exceptions: a page whose own request finds its **Job Application** gone leaves at once, and only its toast waits; a **Job Application** opened from the list that is gone says so at once.
- **Success**: after every create, edit or delete, naming what changed, unless the session has ended. Toggling a flag is its own feedback and gets no toast.
- **Info**: explains a redirect the **User** didn't ask for (a page or record that doesn't exist, a session that expired or ended in another tab).
- **Error**: a failed action with no form to show it in, for example a rolled-back optimistic update. The text says what failed and what to do next.
- Form errors stay inline in the form, and load failures stay inline as an error state with a retry. A toast never replaces either. The one exception: a layout that can't load the **User** has nowhere to show an error state of its own, so it falls through to the app's error screen, where "Reload the page" is the retry.
- What a failed request says. A request that gets no answer at all: "Can't reach the server. Check your connection." Any other failure without field errors (a 500, a 400 without `errors`): what failed, in the **User**'s words. A load error state says "Couldn't load …" beside a "Try again" button ("Couldn't load your job applications."). A failed action with no retry button of its own adds "Try again." ("Couldn't update the note. Try again."). A form's own submit button is its retry, so its form-level message is "Couldn't save the job application. Try again." too.
- A request dropped because the session ended says nothing, neither in a toast nor on its form. That includes a save or delete confirmed while the tab was asking who had logged in in another one, when it was another **User** or the app couldn't tell (`auth/12`).
- A failed optimistic change reports to a **User** who has moved on, so its toast says what failed even when no answer came, naming the record when several can be unanswered at once: "Couldn't delete {position} at {company}. Check your connection." (`job-applications/14`). A **Note** has only its text to name it by, so its toast doesn't: "Couldn't delete the note. Check your connection." The **Note** shows again, or its flag changes back, on its own page (`notes/11`).
- While a modal is open, everything that happens is reported inside the modal. A toast raised meanwhile, by a request from the page behind it or by the session ending, is held by `notify` and shows, for its full time, once no modal is open and the last one's closing animation has finished, unless the session has ended by then: a toast outside an open `<dialog>` sits behind the backdrop and is inert. A modal that goes with its page counts as closed. Callers do nothing for this: the dialog the shared `Modal` and `Drawer` are built on marks itself as on screen (`shared/ui/onScreen.ts`), which `notify` and the list's filter changes both check. The one exception to reporting inside the modal is a failed logout from the menu drawer: the drawer closes and then the toast shows, so the message is the same at every width (`app-shell/04`).
- Silent corrections stay silent: invalid list params falling back to defaults, an out-of-range page moved to the last page, a **User** sent to the list from a **Job Application** whose delete they are waiting on, a logged-in **User** sent from login to home.

### Loading

- While a button's request runs, the button is disabled, shows a small spinner beside its label, keeps its width, and sets `aria-busy`.
- A confirmation closes as soon as it is confirmed, and what it started goes on without it, so it has no loading state. Pressing it again while it animates out does nothing.
- The menu drawer can't be closed while it logs out, except by widening the window.
- Waiting for a page or section shows the shared spinner after about 300 ms, so fast responses never flash it. The list shows skeleton cards on its first load instead.
- Data already on screen stays visible while new data loads, slightly dimmed, with `aria-busy` on its container.
- With `prefers-reduced-motion`, the spinner pulses gently instead of spinning.

## Routing

- A URL that matches no route redirects home, replacing the URL, with the info toast "That page doesn't exist." A logged-out visitor goes through login first and gets the toast on arrival. This covers `/style-guide` in a production build. Built in `job-applications/02`.
- An error thrown while rendering or loading a route shows the app's error screen in place of that route only, so a layout above it, such as the header, stays with its state. A layout that fails itself is replaced by the full-screen form.
