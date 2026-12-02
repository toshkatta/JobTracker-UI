# Notes

Status: ready-for-agent

## Problem Statement

A **Job Application** on its own says where things stand, but not what happened: who the recruiter was, what came up in the second interview, what to ask next time, which one to prioritise. A **User** has nowhere to write that down. The detail page has an empty area reserved for it.

## Solution

The detail page of every **Job Application** shows its **Notes**, oldest first, with when each was written and whether it was edited. A **User** can jot a new **Note** down straight from the page, flag any **Note** as important with one click, edit one in a modal, and delete one after confirming. Every form and modal follows the app-wide "Modals and forms" rules in `CLAUDE.md`, reusing the shared modal, confirmation and form behaviour built for **Job Applications**.

## User Stories

1. As a **User**, I want to see all **Notes** of a **Job Application** on its detail page, so that its whole story is in one place.
2. As a **User**, I want **Notes** listed oldest first, so that they read like a timeline.
3. As a **User**, I want to see when each **Note** was written, so that I know when things happened.
4. As a **User**, I want to see that a **Note** was edited, and when, so that I know it changed after it was written.
5. As a **User**, I want important **Notes** to stand out clearly, so that I spot them at a glance.
6. As a **User**, I want line breaks in a **Note** kept exactly as I typed them, so that lists and paragraphs stay readable.
7. As a **User**, I want **Note** text shown as plain text, never interpreted as markup, so that what I typed is what I see.
8. As a **User**, I want to see how many **Notes** a **Job Application** has, so that I know how much there is to read.
9. As a **User** with no **Notes** on a **Job Application**, I want an empty state that invites me to add one, so that I know where to start.
10. As a **User**, I want **Notes** to load on their own, with their own loading and error-with-retry states, so that a problem with **Notes** doesn't hide the rest of the **Job Application**.
11. As a **User**, I want a box to write a new **Note** directly on the detail page, so that capturing a thought takes no extra clicks.
12. As a **User**, I want to mark a new **Note** as important while writing it, so that I don't have to do it afterwards.
13. As a **User**, I want Enter to add a new line while writing and Ctrl/Cmd+Enter to save, so that I can write multi-line **Notes** and still save from the keyboard.
14. As a **User**, I want to see how many characters I have left as I approach the limit, so that I'm never surprised by a rejected **Note**.
15. As a **User**, I want a **Note** that's empty or only spaces, or longer than the limit, rejected before saving, so that I fix it immediately.
16. As a **User**, I want the box cleared and my new **Note** at the end of the list after saving, so that I see it saved and can write the next one.
17. As a **User**, I want the save button disabled and showing progress while a **Note** saves, so that I don't add it twice.
18. As a **User**, I want to be asked before leaving the page while the new-**Note** box has text in it, so that I never lose a half-written **Note**.
19. As a **User**, I want to flag or unflag a **Note** as important with one click, so that prioritising is effortless.
20. As a **User**, I want the important toggle to show it's working and then reflect the saved state, so that I trust the change went through.
21. As a **User**, I want to edit a **Note** in a modal with its text and important flag already filled in, so that fixing a typo is quick.
22. As a **User**, I want the edit modal to behave like every other modal and form (animations, keyboard, unsaved-changes confirmation, back button closing it, reload reopening it), so that the app feels consistent.
23. As a **User**, I want to see my edited **Note** updated in place after saving, so that I trust it was saved.
24. As a **User**, I want to delete a **Note** after confirming, with the confirmation showing the start of its text, so that I'm sure I'm deleting the right one.
25. As a **User**, I want a deleted **Note** gone from the list immediately after confirming, so that the result is obvious.
26. As a **User**, I want a sensible message, and an up-to-date list, when a **Note** I'm editing or deleting no longer exists, so that I'm not stuck with stale data.
27. As a **User**, I want the backend's validation messages shown next to the field they belong to, so that nothing is rejected without explanation.
28. As a **User** using a keyboard, I want to reach and use every **Note** action (write, save, toggle important, edit, delete) without a mouse, so that I can work however I like.
29. As a **User** of a screen reader, I want **Notes** announced as a list with each one's date, important state and actions labelled with which **Note** they act on, so that I can manage them without seeing the screen.
30. As a **User** on a phone, I want **Notes** and the new-**Note** box to fit my screen, so that I can write one right after a call.
31. As the developer, I want **Note** formatting (dates, "edited" detection, excerpts) as pure, tested domain functions, so that it's consistent and cheap to test.
32. As the developer, I want **Notes** to reuse the shared modal, confirmation and form behaviour, so that the app-wide rules hold without new code.

## Implementation Decisions

- **Feature**: a notes feature following ADR 0001, with `domain` (form schema, "edited" detection, excerpt for confirmations), `api` (query and mutation options on the shared typed client, keyed by **Job Application** id) and `ui` (the **Notes** section, the new-**Note** composer, a **Note** item, the edit modal). The job-applications detail page renders the **Notes** section in its reserved region through the notes feature's public index.
- **List**: one query per **Job Application**; the backend already returns **Notes** oldest first. Rendered as a semantic list with a heading showing the count. Content is rendered as plain text with whitespace and line breaks preserved. Each item shows its created time (formatted with the job-applications timestamp formatter), "edited <time>" when its updated time is later than its created time, and an important marker.
- **Composer (adding)**: an inline form at the end of the list, not a modal, so capturing a **Note** takes no extra clicks. A multi-line content field (required, not only whitespace, at most 2000 characters) and an important checkbox. Ctrl/Cmd+Enter submits, Enter inserts a new line. A remaining-characters counter appears as the limit nears. On success the form resets and the list refetches. It uses the shared form behaviour, including the unsaved-changes guard, so leaving the page with text in it asks first.
- **Important toggle**: a toggle button on each **Note** that sends the whole **Note** (content unchanged, flag flipped) with PUT. It is disabled while the request is in flight and reflects the saved state afterwards; no optimistic update, consistent with the rest of the app.
- **Editing**: a modal over the detail page using the shared modal and form behaviour, prefilled with the **Note**'s content and important flag. Its open state lives in the detail page's search params (`dialog=edit-note` plus the **Note**'s id), so back closes it and reload reopens it. A `dialog=edit-note` naming a **Note** that isn't in the list is ignored.
- **Deleting**: the shared confirmation, showing an excerpt of the **Note** and "Cancel" focused first. Confirming deletes and the list refetches.
- **Errors**: backend problem+json field errors mapped onto fields with the auth error-mapping function; other failures show a form-level message (composer, edit modal) or an inline message on the **Note** (toggle). A 404 on editing, toggling or deleting means the **Note** is gone: show a short message and refetch the list.
- **Cache**: every **Note** mutation invalidates that **Job Application**'s **Notes** query. Deleting the **Job Application** removes its **Notes** query too.
- **API contract used**: `GET` and `POST /api/job-applications/{id}/notes`, `PUT` and `DELETE /api/job-applications/{id}/notes/{noteId}`. A **Note** carries `id`, `jobApplicationId`, `content`, `important`, `createdAt`, `updatedAt`. `important` defaults to false when omitted.
- **Styling**: same approach as the other features: plain, semantic, accessible markup, using the design's shared primitives and tokens if they exist when this is built, otherwise restyled as part of the design work.

## Testing Decisions

- **What makes a good test**: it drives the detail page as a **User** does and asserts only on what they see, the URL, focus, and the requests that reach the network. Components and query options are free to change shape.
- **Route-level browser tests with MSW (the main seam, from project setup)**: rendering (order, count, plain text with line breaks, created time, "edited" shown only when updated later, important marker); empty, loading and error-with-retry states that don't affect the rest of the detail page; composer (Ctrl/Cmd+Enter saves, Enter adds a line, whitespace-only and over-limit rejected, counter near the limit, form resets and the new **Note** appears last, backend field errors, leaving with text asks first); important toggle (sends the flipped flag with unchanged content, disabled while saving, shows the saved state); edit modal (prefilled, URL param set, back closes, reload reopens, saves and updates in place, unsaved-changes confirmation); delete (excerpt shown, cancel changes nothing, confirm removes it); a 404 on any **Note** mutation shows the message and refreshes the list.
- **Unit tests (Node project)**: the pure notes `domain` functions: "edited" detection and the confirmation excerpt (truncation at a word boundary with an ellipsis), and the form schema (whitespace-only and length limit).
- **End-to-end (Playwright, local only)**: against the real backend: on a **Job Application**'s detail page, add a **Note** with a line break, flag it important, edit its text, reload and see the changes kept, delete it.
- **Prior art**: the job-applications route tests for the detail page, modals, confirmation and unsaved-changes guard, and the auth error-mapping unit tests.

## Out of Scope

- Rich text or markdown in **Notes**, attachments, links turned into anchors.
- Filtering, searching or reordering **Notes**; showing **Notes** or an important-**Note** indicator on the list page.
- Optimistic updates for the important toggle or anything else.
- Any backend change.

## Further Notes

- Implemented after the job-applications spec: it renders inside the detail page and reuses the shared modal, confirmation and form behaviour built there.
- Requires the backend's note-editing work (PUT for a **Note**) and the `updatedAt` field on **Notes** from its statuses-and-dates work in the OpenAPI document before `gen:api` can produce the types. Listing, adding and deleting work against the current API.
- Relevant decisions: ADR 0001 (feature folders; features reach each other only through their public index), ADR 0003 (same-origin `/api`). Vocabulary from `GLOSSARY.md`: **Note**, **Job Application**, **User**. App-wide modal and form rules: `CLAUDE.md`, "Modals and forms".
