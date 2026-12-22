# 02: Add a note

**What to build:** At the end of the **Notes** list a **User** writes a new **Note**, optionally flags it important, presses Ctrl/Cmd+Enter (Enter adds a new line), and sees it appear last while the box clears for the next one. Empty, whitespace-only or over-long text is caught before sending, with a remaining-characters counter as the 2000 limit nears, and backend messages land on the field. Leaving the page with text in the box asks first. See the parent spec, `.scratch/notes/spec.md`, and the "Modals and forms" rules in `docs/ui-behaviour.md`.

**Blocked by:** 01 (See a job application's notes)

**Status:** done

- [x] An inline composer using the shared form behaviour: multi-line content and an important checkbox, both labelled
- [x] Form schema: content required, not only whitespace, at most 2000 characters counted in Unicode code points as the API counts them (an emoji counts as 1); unit tested at the edge values: 2000 characters accepted and 2001 rejected, 2000 emoji accepted and 2001 rejected
- [x] Ctrl/Cmd+Enter submits; Enter inserts a new line; the submit is the shared `Button`, loading while saving
- [x] A remaining-characters counter, counting code points like the schema, appears as the limit nears and is announced politely
- [x] On success the form resets, the created **Note** from the response is appended to the cached **Notes** (no optimistic update) so it appears last, and the success toast "Note added" shows
- [x] Backend field errors mapped with the auth error-mapping function (backend text shown as-is); other failures, including a 400 without `errors`, show a form-level message; a "Job application not found" 404 runs the not-found redirect, skipping the unsaved-changes guard
- [x] The shared unsaved-changes guard applies: leaving the page with text in the composer opens the discard confirmation (in-app) or the browser prompt (reload/close)
- [x] Route-level browser tests (MSW) cover: Ctrl/Cmd+Enter saves; Enter adds a line; whitespace-only and over-limit rejected without a request; counter near the limit; reset, new **Note** last and the toast; important flag sent; backend field error; leaving with text asks first, through the detail page's back link (an in-app link; `job-applications/07` couldn't test one, since a modal makes the page behind it inert) and through the browser back button
- [x] Playwright e2e: add a **Note** containing a line break against the real backend and see it shown with the line break

## Comments

- The spec leaves these to the implementer: the counter shows from 200 characters left and reads "12 characters left", then "3 characters over the limit"; it sits across from the "New note" label, so nothing moves when it appears; the empty error reads "Write something first."; the form-level error reads "Couldn't save the note. Try again."; focus returns to the box after a save; the box and its flag are locked while saving, since a change made then would be cleared with the saved **Note**; the box shows once the **Notes** have loaded.
- Ctrl/Cmd+Enter in the shared `Textarea` presses the form's submit button instead of submitting the form directly, because a second press while saving added the **Note** twice.
- This is the first form with the unsaved-changes guard that leaves the rest of the page usable, so two navigations that a modal used to make unreachable became forced ones ("Forced navigations skip the unsaved-changes guard", `docs/ui-behaviour.md`): leaving after the **Job Application** is deleted, and going to login after logging out. Before the change, "Keep editing" after a logout left the **User** on a page with no session and "Log out" disabled.
- Logging out with a half-written **Note** loses it without asking, against user story 18. Asked whether "Log out" should ask first, the **User** answered "yes"; ticket 06 does it.
- The page stays usable around the box, so "Note added" can show behind a modal opened while the **Note** saves, and back with unsaved changes in both the box and the edit modal asks "Discard changes?" twice; both were run in a browser test. The **User** answered "this should be handled but I'm not sure how exactly", then "yes" to asking once for the whole page (ticket 06) and holding toasts while a modal is open (ticket 07).
