# Notes

Status: ready-for-agent

## Problem Statement

A **Job Application** on its own says where things stand, but not what happened: who the recruiter was, what came up in the second interview, what to ask next time, which one to prioritise. A **User** has nowhere to write that down. The detail page has an empty area reserved for it.

## Solution

The detail page of every **Job Application** shows its **Notes**, oldest first, with when each was written and whether, and when, it was last updated. A **User** can jot a new **Note** down straight from the page, flag any **Note** as important with one click, edit one in a modal, and delete one after confirming. Every form and modal follows the app-wide "Modals and forms" rules in `docs/ui-behaviour.md`, reusing the shared modal, confirmation and form behaviour built for **Job Applications**. Adding, editing and deleting confirm themselves with a toast, and waits show loading states (the "Notifications and loading" rules in `docs/ui-behaviour.md`).

## User Stories

1. As a **User**, I want to see all **Notes** of a **Job Application** on its detail page, so that its whole story is in one place.
2. As a **User**, I want **Notes** listed oldest first, so that they read like a timeline.
3. As a **User**, I want to see when each **Note** was written, so that I know when things happened.
4. As a **User**, I want to see that a **Note** was updated after it was written (its text or its important flag), and when, so that I know it changed.
5. As a **User**, I want important **Notes** to stand out clearly, so that I spot them at a glance.
6. As a **User**, I want line breaks in a **Note** kept exactly as I typed them, so that lists and paragraphs stay readable.
7. As a **User**, I want **Note** text shown as plain text, never interpreted as markup, so that what I typed is what I see.
8. As a **User**, I want to see how many **Notes** a **Job Application** has, so that I know how much there is to read.
9. As a **User** with no **Notes** on a **Job Application**, I want an empty state that invites me to add one, so that I know where to start.
10. As a **User**, I want **Notes** to load on their own, with their own loading (a spinner if it takes more than a moment) and error-with-retry states, so that a problem with **Notes** doesn't hide the rest of the **Job Application**.
11. As a **User**, I want a box to write a new **Note** directly on the detail page, so that capturing a thought takes no extra clicks.
12. As a **User**, I want to mark a new **Note** as important while writing it, so that I don't have to do it afterwards.
13. As a **User**, I want Enter to add a new line while writing and Ctrl/Cmd+Enter to save, so that I can write multi-line **Notes** and still save from the keyboard.
14. As a **User**, I want to see how many characters I have left as I approach the limit, so that I'm never surprised by a rejected **Note**.
15. As a **User**, I want a **Note** that's empty or only spaces, or longer than the limit, rejected before saving, so that I fix it immediately.
16. As a **User**, I want the box cleared and my new **Note** at the end of the list after saving, so that I see it saved and can write the next one.
17. As a **User**, I want the save button disabled and showing progress while a **Note** saves, so that I don't add it twice.
18. As a **User**, I want to be asked before leaving the page while the new-**Note** box has text in it, so that I never lose a half-written **Note**.
19. As a **User**, I want to flag or unflag a **Note** as important with one click, so that prioritising is effortless.
20. As a **User**, I want the important toggle to change instantly, and change back with a message if saving fails, so that flagging feels immediate and I can still trust what I see.
21. As a **User**, I want to edit a **Note** in a modal with its text and important flag already filled in, so that fixing a typo is quick.
22. As a **User**, I want the edit modal to behave like every other modal and form (animations, keyboard, unsaved-changes confirmation), so that the app feels consistent.
23. As a **User**, I want to see my edited **Note** updated in place after saving, so that I trust it was saved.
24. As a **User**, I want a short success message after I add, edit or delete a **Note**, so that I know it worked.
25. As a **User**, I want saving an edit I didn't change to just close the modal, so that the **Note** isn't marked as updated for nothing.
26. As a **User**, I want to delete a **Note** after confirming, with the confirmation showing the start of its text, so that I'm sure I'm deleting the right one.
27. As a **User**, I want a deleted **Note** gone from the list the moment I confirm, and back with an error message if deleting fails, so that the result is obvious.
28. As a **User**, I want a message, and an up-to-date list, when a **Note** I'm editing, flagging or deleting no longer exists, so that I'm not stuck with stale data.
29. As a **User**, I want to be taken to my list, with a message saying the **Job Application** couldn't be found, when it was deleted elsewhere (in another tab, say), so that I'm not left retrying something that can't come back.
30. As a **User**, I want anything the backend still rejects shown next to the field it belongs to, so that nothing is rejected without explanation.
31. As a **User** using a keyboard, I want to reach and use every **Note** action (write, save, toggle important, edit, delete) without a mouse, so that I can work however I like.
32. As a **User** of a screen reader, I want **Notes** announced as a list with each one's date, important state and actions labelled with which **Note** they act on, so that I can manage them without seeing the screen.
33. As a **User** on a phone, I want **Notes** and the new-**Note** box to fit my screen, so that I can write one right after a call.
34. As the developer, I want **Note** formatting (dates, "updated" detection, excerpts) as pure, tested domain functions, so that it's consistent and cheap to test.
35. As the developer, I want **Notes** to reuse the shared modal, confirmation and form behaviour, so that the app-wide rules hold without new code.

## Implementation Decisions

- **Feature**: a notes feature following ADR 0001, with `domain` (form schema, "updated" detection, excerpt for confirmations), `api` (query and mutation options on the shared typed client, keyed by **Job Application** id) and `ui` (the **Notes** section, the new-**Note** composer, a **Note** item, the edit modal). The job-applications detail page renders the **Notes** section in its reserved region through the notes feature's public index.
- **List**: one query per **Job Application**; the backend already returns **Notes** oldest first. Rendered as a semantic list with a heading showing the count. Content is rendered as plain text with whitespace and line breaks preserved. Each item shows its created time (formatted with the app's shared date-time formatter, `shared/time/instants.ts`), "updated <time>" when its updated time is later than its created time, and an important marker. The backend moves `updatedAt` on every PUT, so a flag change counts as an update as much as a text edit does; that's why the label says "updated", not "edited". The comparison parses both timestamps with `new Date(iso)` and compares times, never the raw strings.
- **Composer (adding)**: an inline form at the end of the list, not a modal, so capturing a **Note** takes no extra clicks. A multi-line content field (required, not only whitespace, at most 2000 characters) and an important checkbox. Ctrl/Cmd+Enter submits, Enter inserts a new line. A remaining-characters counter appears as the limit nears. On success the form resets, the created **Note** from the response is appended to the cached list, and the success toast "Note added" shows. The submit is the shared `Button`, loading while saving. No optimistic update: the form waits for the server so its errors land on the field. It uses the shared form behaviour, including the unsaved-changes guard, so leaving the page with text in it asks first.
- **Important toggle**: a toggle button on each **Note** that sends the whole **Note** (content unchanged, flag flipped) with PUT. Optimistic: the cached **Note** flips at once (after cancelling any in-flight **Notes** fetch); on success it is replaced by the **Note** from the response; on failure only that **Note** changes back, keeping whatever changed meanwhile, and the error toast "Couldn't update the note. Try again." shows. No success toast: the toggle changing is its own feedback. Further clicks on that **Note**'s toggle are ignored until the request settles, so two PUTs never race.
- **Editing**: a modal over the detail page using the shared modal and form behaviour, prefilled with the **Note**'s content and important flag. The detail page holds which **Note** is being edited; it isn't in the URL (`docs/ui-behaviour.md`, "Modals"; the **User** dropped modal state from the URL in `job-applications/05`). On success the **Note** from the response replaces the cached one, the modal closes and then the success toast "Note saved" shows. Saving with no unsaved changes closes the modal without sending anything and without a toast, since any PUT moves `updatedAt`.
- **Deleting**: the shared confirmation, showing an excerpt of the **Note** and "Cancel" focused first. Optimistic: the confirmation closes at once and the **Note** is hidden while its delete is unanswered, whatever reloads the list meanwhile; once the request succeeds it is taken off the cached list, with the success toast "Note deleted"; on failure only that **Note** shows again in its place, keeping whatever changed meanwhile, with the error toast "Couldn't delete the note. Try again." Leaving the page doesn't stop it: its toast shows wherever the **User** is, except that a late "Job application not found" says and does nothing once they have moved to another page. The deleted **Note**'s button is gone, so focus goes to the "Notes" heading (`notes/09`).
- **Errors**: backend problem+json field errors mapped onto fields with the auth error-mapping function; the backend's text is shown as-is; other failures, including a 400 without `errors`, show a form-level message in the composer or edit modal, or an error toast for the toggle and delete (which have no form). Failure texts follow `docs/ui-behaviour.md`, "Notifications" (a failure with no response says "Can't reach the server. Check your connection."). Every **Note** endpoint checks the parent first, so a 404 is read by its problem `title`: "Note not found" on editing, toggling or deleting means the **Note** is gone, so the info toast "That note no longer exists." shows (after the edit modal closes, if it was open) and the list is refetched; "Job application not found", on any **Note** request including the list, means the **Job Application** is gone, so the job-applications not-found redirect runs: back to the list with the "couldn't find" toast, skipping the unsaved-changes guard, since a half-written **Note** for a deleted **Job Application** can't be saved. The exception is a **Job Application** the **User** is deleting themselves: that delete alone decides the toast (`notes/08`).
- **One question per page** (ticket 06): the new-**Note** box can hold text while a modal has unsaved changes too, so leaving asks "Discard changes?" once for the whole page, and "Log out" asks before the session ends. Closing a modal asks about that modal only.
- **Toasts and modals** (ticket 07): a **Note** request can be answered while a modal is open, so `notify` holds toasts until no modal is open.
- **Cache**: the **Notes** query is updated directly from responses (add, edit, toggle, delete) or optimistically (toggle) as described above; a **Note** being deleted is hidden, not removed; a "Note not found" 404 triggers a refetch. Deleting the **Job Application** removes its **Notes** query too. Optimistic updates suit **Notes** where they don't suit **Job Applications**: the list is one small, unpaged, server-ordered array, and a toggle or delete can't fail validation.
- **API contract used**: `GET` (200, oldest `createdAt` first, not paged) and `POST` (201) `/api/job-applications/{id}/notes`, `PUT` (200 with the updated **Note**) and `DELETE` (204) `/api/job-applications/{id}/notes/{noteId}`. A **Note** carries `id`, `jobApplicationId`, `content`, `important`, `createdAt`, `updatedAt` (equal to `createdAt` until the first PUT; any PUT moves it). Content is not blank and at most 2000 characters, counted in Unicode code points (checked against the running API: 2000 emoji are accepted and 2001 refused), so the counter counts code points too, not JavaScript's UTF-16 `length`. `important` defaults to false when omitted, on PUT too, so the toggle and the edit always send it. A 404 is titled "Job application not found" or "Note not found"; a non-UUID id gets a 400.
- **Loading**: the **Notes** section shows the shared spinner after about 300 ms on its first load, scoped to the section so the rest of the detail page stays usable. Buttons that send requests (composer save, edit save, retry) use the shared `Button` with `isLoading`.
- **Styling**: built from the design's tokens and shared building blocks (`.scratch/design/spec.md`). The **Notes** fill the right-hand column of the detail page on wide screens and sit below the details on narrow ones; the important marker and toggle use the accent.

## Testing Decisions

- **What makes a good test**: it drives the detail page as a **User** does and asserts only on what they see, the URL, focus, and the requests that reach the network. Components and query options are free to change shape.
- **Route-level browser tests with MSW (the main seam, from project setup)**: rendering (order, count, plain text with line breaks, created time, "updated" shown only when updated later, important marker); empty, loading (delayed spinner) and error-with-retry states that don't affect the rest of the detail page; a "Job application not found" 404 on the list redirects to the list with the "couldn't find" toast; composer (Ctrl/Cmd+Enter saves, Enter adds a line, whitespace-only and over-limit rejected, counter near the limit, form resets, the new **Note** appears last and "Note added" shows, backend field errors, leaving with text asks first); important toggle (sends the flipped flag with unchanged content, flips before the response arrives, a second click while saving sends nothing, no success toast, rolls back with the error toast on failure); edit modal (prefilled, saves and updates in place with "Note saved" after it closes, saving unchanged sends nothing, unsaved-changes confirmation); delete (excerpt shown, cancel changes nothing, confirm closes the confirmation and removes it before the response arrives, "Note deleted" on success, restored with the error toast on failure); a "Note not found" 404 on any **Note** mutation shows the info toast and refreshes the list; a "Job application not found" 404 redirects to the list with its toast, even with text in the composer.
- **Unit tests (Node project)**: the pure notes `domain` functions: "updated" detection (including microsecond timestamps) and the confirmation excerpt (truncation at a word boundary with an ellipsis), and the form schema (whitespace-only and length limit).
- **End-to-end (Playwright, local only)**: against the real backend: on a **Job Application**'s detail page, add a **Note** with a line break, flag it important, edit its text, reload and see the changes kept with "updated", delete it.
- **Prior art**: the job-applications route tests for the detail page, modals, confirmation and unsaved-changes guard, and the auth error-mapping unit tests.

## Out of Scope

- Rich text or markdown in **Notes**, attachments, links turned into anchors.
- Filtering, searching or reordering **Notes**; showing **Notes** or an important-**Note** indicator on the list page.
- Optimistic updates for adding or editing a **Note** (forms wait for the server so its errors land on the field).
- Telling a text edit apart from a flag change (the backend has one `updatedAt` for both).
- Any backend change.

## Further Notes

- Implemented after the job-applications spec: it renders inside the detail page and reuses the shared modal, confirmation and form behaviour built there.
- Relevant decisions: ADR 0001 (feature folders; features reach each other only through their public index), ADR 0003 (same-origin `/api`). Vocabulary from `GLOSSARY.md`: **Note**, **Job Application**, **User**. App-wide modal and form rules: `docs/ui-behaviour.md`, "Modals and forms".
