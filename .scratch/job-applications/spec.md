# Job applications

Status: ready-for-agent

## Problem Statement

Once logged in, a **User** lands on a placeholder page. The whole point of JobTracker is to keep track of every job they have applied to and where each one stands, and none of that exists yet. They can't record a **Job Application**, see their **Job Applications** at a glance, narrow them down by **Status**, put them in a useful order, look at one in detail, correct it as things change, or remove one they no longer want.

## Solution

The home page becomes the **User**'s list of **Job Applications**, newest **Applied On** first, with a **Status** filter, sortable columns and paging, all reflected in the URL so any view can be bookmarked, reloaded or reached with the back button. A "New job application" modal opens over the list; each **Job Application** has its own detail page, where an edit modal and a delete confirmation open over it. Modals and forms behave the same way everywhere in the app (the "Modals and forms" rules in `CLAUDE.md`): animated, keyboard friendly, and never losing unsaved changes without asking. This spec is the first to need them, so it builds that shared behaviour. The detail page leaves room for the **Notes**, which a later spec adds.

## User Stories

### List

1. As a **User**, I want my home page to be the list of my **Job Applications**, so that what I care about is the first thing I see after logging in.
2. As a **User**, I want each row to show company, position, **Status**, **Applied On** and salary, so that I can scan everything important at a glance.
3. As a **User**, I want the list ordered newest **Applied On** first by default, so that recent activity is on top.
4. As a **User**, I want to filter the list by one **Status**, so that I can focus on, say, everything at **Interview**.
5. As a **User**, I want to clear the **Status** filter in one action, so that I can get back to everything.
6. As a **User**, I want to sort by company, position, **Status**, **Applied On** or salary, so that I can find things the way I'm thinking about them.
7. As a **User**, I want clicking a column's sort control again to reverse its order, so that I can flip between ascending and descending.
8. As a **User**, I want to see which column the list is sorted by and in which direction, so that I understand the order I'm looking at.
9. As a **User**, I want the list split into pages, so that it stays fast and readable when I have many **Job Applications**.
10. As a **User**, I want to move to the next, previous, first and last page, so that I can reach any part of the list.
11. As a **User**, I want to see how many **Job Applications** match the current view and which page I'm on, so that I know how much there is.
12. As a **User**, I want the filter, sort and page kept in the URL, so that reloading, bookmarking or sharing a link reopens exactly that view.
13. As a **User**, I want the back button to return to my previous filter, sort or page, so that browsing the list feels like browsing pages.
14. As a **User**, I want the default view to have a clean URL, so that links to the home page stay simple.
15. As a **User**, I want a broken or outdated link (unknown **Status**, nonsense sort, bad page number) to show a sensible view instead of an error, so that old bookmarks keep working.
16. As a **User**, I want to be taken to the last page when a link points past it, so that I never see an empty page that should have results.
17. As a **User** with no **Job Applications** yet, I want an empty state that invites me to create my first one, so that I know what to do next.
18. As a **User** whose filter matches nothing, I want to be told so and offered to clear the filter, so that I don't think my data is gone.
19. As a **User**, I want a clear loading state while the list loads, so that I know something is happening.
20. As a **User**, I want an error message with a way to retry when the list fails to load, so that a temporary problem doesn't strand me.
21. As a **User**, I want salaries shown with thousands separators and aligned digits, so that I can compare them at a glance.
22. As a **User**, I want an empty salary shown as clearly missing rather than as zero, so that I don't confuse "unknown" with "nothing".
23. As a **User**, I want **Statuses** shown with the names used everywhere in JobTracker (Applied, Interview, Offer, Accepted, Rejected, Withdrawn), so that the language is consistent.
24. As a **User**, I want dates shown unambiguously (e.g. 2 Dec 2026), so that I never misread day and month.
25. As a **User**, I want to open any **Job Application** from the list, so that I can see everything about it.

### Creating

26. As a **User**, I want a "New job application" action on the list that opens a modal over it, so that I can record one without losing my place.
27. As a **User**, I want to enter company, position, **Status**, **Applied On** and an optional salary, so that I capture what matters.
28. As a **User**, I want **Applied On** to default to today and **Status** to default to **Applied**, so that recording something I just applied to takes seconds.
29. As a **User**, I want to be prevented from entering an **Applied On** date in the future, so that my records stay truthful.
30. As a **User**, I want to be told when a required field is empty, too long, or the salary isn't a whole non-negative number, so that I can fix it before saving.
31. As a **User**, I want the backend's validation messages shown next to the fields they belong to, so that nothing is rejected without explanation.
32. As a **User**, I want to land on the new **Job Application**'s detail page after creating it, so that I can see it saved and add **Notes**.

### Detail

33. As a **User**, I want the detail page to show every field plus when the **Job Application** was created and last updated, so that I have the full picture.
34. As a **User**, I want the detail page to have its own URL, so that I can bookmark or reopen a specific **Job Application**.
35. As a **User**, I want a "not found" page with a way back to my list when a **Job Application** doesn't exist or isn't mine, so that a stale link isn't a dead end.
36. As a **User**, I want a way back from the detail page to the list view I came from, so that I don't lose my filter, sort or page.

### Editing and deleting

37. As a **User**, I want to edit a **Job Application** in a modal over its detail page, with the form already filled in, so that updating it is quick and I keep my context.
38. As a **User**, I want to change the **Status** to any other **Status**, including back to an earlier one, so that I can correct mistakes and record what really happened.
39. As a **User**, I want to see my changes on the detail page and in the list right after saving, so that I trust they were saved.
40. As a **User**, I want to delete a **Job Application** from its detail page, so that I can remove ones I no longer want to track.
41. As a **User**, I want to confirm before deleting, with a warning that its **Notes** go too, so that I don't lose data by accident.
42. As a **User**, I want to land on my list after deleting, with the deleted **Job Application** gone, so that the result is obvious.

### Modals (app-wide)

43. As a **User**, I want modals to zoom in when they open and zoom out when they close, so that it's clear where they come from and go.
44. As a **User**, I want the page behind a modal slightly darkened and blurred, animated with the modal, so that my attention goes to the modal.
45. As a **User** who has asked their system to reduce motion, I want modals to fade instead of zoom, so that the app doesn't make me uncomfortable.
46. As a **User**, I want the page behind a modal to stop scrolling, so that I don't lose my place underneath.
47. As a **User**, I want clicks on the page behind a modal to have no effect, so that I can't trigger something I can't see properly.
48. As a **User**, I want Escape and the close button to close a modal, and a stray click on the backdrop to do nothing, so that dismissing it is effortless but never accidental.
49. As a **User** using a keyboard, I want focus to move into a modal when it opens, stay inside it, and return to where I was when it closes, so that I never get lost.
50. As a **User**, I want the back button to close a create or edit modal rather than leave the page, so that it behaves like the phone and browser habits I already have.
51. As a **User**, I want a create or edit modal to still be open after I reload, so that a reload doesn't throw me out of what I was doing.
52. As a **User** on a phone, I want form modals to fill the screen, so that the fields are comfortable to use.

### Forms (app-wide)

53. As a **User**, I want pressing Enter in a field to validate the form and save it if everything is valid, so that I don't have to reach for the mouse.
54. As a **User**, I want focus to jump to the first invalid field when validation fails, with its error announced, so that I know what to fix.
55. As a **User**, I want the save button disabled and showing progress while saving, and the modal unable to close mid-save, so that I neither create duplicates nor lose track of the request.
56. As a **User**, I want to be asked "Discard changes?" before a modal with unsaved changes closes, whether I pressed Escape, the close button or the back button, so that I never lose work by accident.
57. As a **User**, I want the same question when I follow a link or am navigated away while a form has unsaved changes, so that leaving any way is safe.
58. As a **User**, I want the browser to ask before reloading or closing the tab while a form has unsaved changes, so that even those don't lose my work silently.
59. As a **User**, I want the discard confirmation to open on top of the form, animated like any modal, with "Keep editing" as the safe choice, so that I can go back to my changes in one step.
60. As a **User**, I want Escape in the discard confirmation to take me back to the form rather than discard, so that a reflexive keypress never deletes my work.
61. As a **User**, I want a form I changed and then changed back to count as unchanged, so that I'm not asked about changes that aren't there.

### Cross-cutting

62. As a **User** of a screen reader, I want the list to be a proper table with announced sort order, labelled controls, modals announced as dialogs with titles, and errors announced, so that I can use everything without seeing it.
63. As a **User** on a phone, I want the list to fit my screen, so that I can update a **Job Application** right after a call.
64. As the developer, I want one shared modal and one shared form behaviour that every feature reuses, so that the rules in `CLAUDE.md` hold everywhere without being rebuilt.
65. As the developer, I want **Status** names, date handling and salary formatting as pure, tested domain functions, so that every screen formats them identically.
66. As the developer, I want the list's URL state defined by one validated schema, so that the router, links and tests all agree on it.
67. As the developer, I want create and edit to share one form, so that validation and layout stay identical.

## Implementation Decisions

- **Shared modal (shared UI)**: one modal primitive on the native `<dialog>` element, opened modally, which gives the inert background, focus containment and Escape handling natively. Open and close animations (zoom plus fade on the modal; fade plus a light darkening and blur on the backdrop) are pure CSS transitions on the dialog and its backdrop, including the exit animation. Plain CSS is tried first; an animation library is introduced only if that gets too complicated. Reduced motion swaps zoom for a plain fade. Page scroll is locked while any modal is open, with the scrollbar's space kept so the layout doesn't shift. A click on the backdrop does nothing. The primitive exposes a "request close" hook so a form inside can veto closing. Modals stack, and only the topmost reacts to Escape. On narrow screens a form modal fills the screen. Animation timing comes from tokens.
- **Shared confirmation**: a small confirmation modal built on the same primitive (title, message, a safe action that gets initial focus, a destructive action). Used for "Discard changes?" and for deleting.
- **Shared form behaviour (shared UI)**: a wrapper around React Hook Form that every data-editing form uses. Enter submits from single-line fields and Ctrl/Cmd+Enter from multi-line ones; validation runs before submission; on failure focus moves to the first invalid field and errors are announced through a live region; while submitting, the submit button is disabled and the containing modal can't close. Unsaved changes are measured against the form's starting values. While there are unsaved changes, every way out (the modal's request-close, browser back, in-app links and programmatic navigation through the router's navigation blocker) shows the discard confirmation on top, and reload or closing the tab triggers the browser's native prompt. Login and register don't opt into the unsaved-changes guard.
- **Feature**: a job-applications feature following ADR 0001, with `domain` (status names, date and salary formatting, the list search schema, the form schema), `api` (query and mutation options on the shared typed client) and `ui` (list, detail, the create/edit form, the delete confirmation).
- **Routes**: the home route (`/`) becomes the list, replacing the placeholder, inside the protected layout from auth. Detail at `/job-applications/$id`. No separate create or edit routes.
- **Modal state in the URL**: the create modal is open when the list's search params say so (`dialog=new`); the edit modal is open when the detail page's search params say so (`dialog=edit`). Opening pushes a history entry, so back closes the modal (through the unsaved-changes guard) and reload reopens it. The delete confirmation and the discard confirmation are not in the URL.
- **List URL state**: one Zod schema for the home route's search params: `status` (one of the six, optional), `sort` (field and direction; fields `appliedOn`, `company`, `position`, `status`, `salary`), `page` (1-based for people; converted to the API's 0-based page), and `dialog`. Invalid values fall back to their defaults rather than erroring. Defaults (no filter, `appliedOn` descending, page 1, no dialog) are omitted from the URL. Page size is fixed at 20.
- **Out-of-range pages**: when the requested page is past the last page and there are results, the URL is replaced with the last page.
- **Sorting UI**: column headers act as sort controls; choosing the current column flips its direction, choosing another column starts it descending for `appliedOn` and `salary`, ascending for text columns. The sorted column exposes its direction to assistive technology. Changing filter or sort resets to page 1.
- **List data**: one query keyed by the list's filter, sort and page; the backend's paged response gives rows, total count and total pages. Previous data stays visible while the next page loads, so the table doesn't flash empty.
- **Formatting (domain functions)**: **Status** names exactly as in the glossary; dates in a fixed English, day-month-year style ("2 Dec 2026"); timestamps with date and time; salary as a plain grouped number with tabular digits and no currency (the API has none), and a visible "not set" marker when absent.
- **Applied On handling**: treated as a calendar date with no time or zone. "Today" is the **User**'s local date. Values travel as `YYYY-MM-DD` and are never parsed through a UTC timestamp, so a date can't shift by a day.
- **Form**: one form for create and edit, on the shared form behaviour, with a Zod schema. Fields: company and position (required, at most 100 characters), **Status** (required, defaults to **Applied** on create), **Applied On** (required, not in the future, defaults to today on create), salary (optional, whole number ≥ 0). Backend problem+json field errors are mapped onto fields with the error-mapping function from auth; other failures show a form-level message and the modal stays open. Edit sends the whole record (the API replaces all fields).
- **After mutations**: create closes the modal and navigates to the new **Job Application**'s detail page, replacing the modal's history entry; edit closes the modal on the detail page, replacing its history entry; delete navigates to the list with its default view. Successful saves never trigger the unsaved-changes guard.
- **Cache**: create, edit and delete invalidate all list queries; edit updates the detail query; delete removes it. No optimistic updates.
- **Detail page**: all fields, created and updated timestamps, Edit and Delete actions, a link back to the list that restores the list view the **User** came from (carried in router state, falling back to the default view), and an empty region where the **Notes** spec will render.
- **Not found**: a 404 from the API (including another **User**'s **Job Application**, which the backend deliberately reports as not found) renders a not-found state with a link to the list. A `dialog=edit` param on a missing **Job Application** is ignored.
- **Delete**: the shared confirmation, naming the company and position and stating that its **Notes** will be deleted too, with "Cancel" focused first.
- **States**: loading, empty (no **Job Applications** at all, with a create action), filtered-empty (with a clear-filter action), and error (with retry) on the list; loading and error on detail.
- **API contract used**: `GET /api/job-applications` (query: `status`, `page`, `size`, `sort`; paged response), `POST /api/job-applications` (201 with the created record), `GET`, `PUT` and `DELETE /api/job-applications/{id}`. Records carry `id`, `company`, `position`, `status`, `salary`, `appliedOn`, `createdAt`, `updatedAt`. Six statuses; default backend sort `appliedOn,desc`.
- **Styling**: same approach as auth: plain, semantic, accessible markup, using the design's shared primitives and tokens if they already exist when this is built, otherwise restyled as part of the design work. The modal's animation, backdrop and scroll-lock behaviour are built here regardless, since they are behaviour, not look.

## Testing Decisions

- **What makes a good test**: it drives the app as a **User** does, through rendered routes, and asserts only on what they see, the URL, focus, and the requests that reach the network. Query options, components, schemas and the shared modal's internals are free to change shape as long as behaviour holds.
- **Route-level browser tests with MSW (the main seam, from project setup)**:
  - List: rendering and formatting; default order; changing filter, sort and page updates both the URL and the request; a deep link with params renders that view; back restores the previous view; invalid params fall back to defaults; out-of-range page moves to the last page; empty, filtered-empty, loading-retained and error-with-retry states.
  - Create: the modal opens from the list and sets the URL; defaults; Enter with invalid data focuses the first invalid field and sends nothing; Enter with valid data saves; backend field errors land on their fields; success lands on the detail page and the list is refreshed; reload with `dialog=new` reopens the modal.
  - Detail, edit and delete: fields, timestamps, back link restoring the list view, 404 state; edit modal prefilled, status changed backwards succeeds, detail and list refreshed; delete cancel changes nothing, confirm deletes and lands on the list.
  - Modal and form rules, exercised through the job-applications modals: Escape and the close button close an unchanged form; a backdrop click does nothing; Escape, the close button, the browser back button and an in-app link each open the discard confirmation when there are unsaved changes; "Keep editing" and Escape in the confirmation return to the form with values intact; "Discard" closes it; changing a field and changing it back counts as unchanged; the page behind can't be clicked and doesn't scroll while open; focus moves in on open and back to the opener on close; the modal can't close while saving.
  - Animation: asserted only as observable outcomes (the modal ends up open or closed and removed from the accessibility tree), not timings. One test with reduced motion emulated checks the modal still opens and closes.
- **Unit tests (Node project)**: the pure job-applications `domain` functions: **Status** names, date-only parsing and formatting (including that a date never shifts across time zones), today's local date, salary formatting including the missing case, and the list search schema (defaults, fallbacks, page conversion).
- **End-to-end (Playwright, local only)**: against the real backend: log in, create a **Job Application** through the modal using only the keyboard, see it on its detail page and at the top of the list, edit its **Status**, filter by that **Status** and find it, delete it and see it gone. The browser's native leave-page prompt is checked here once, since only a real browser shows it.
- **Prior art**: the auth route tests (rendering protected routes with a logged-in session through MSW) and the auth error-mapping unit tests.

## Out of Scope

- **Notes** on the detail page (the notes spec).
- Text search, filtering by more than one **Status**, filtering by date range, choosing the page size.
- Changing **Status** directly from the list row; bulk actions.
- Optimistic updates and detecting concurrent edits from another tab or device.
- Currency, locale-specific formatting, or any field the API doesn't have (job posting link, location, contact).
- Any backend change.

## Further Notes

- Implemented after project setup and auth: it relies on the protected layout, the session, the auth middleware, and the error-mapping function from auth.
- Requires the backend's statuses-and-dates work: the six statuses, `appliedOn`, `createdAt`, `updatedAt`, and the `appliedOn,desc` default sort must be in the OpenAPI document before `gen:api` can produce the types.
- The modal and form rules are app-wide and live in `CLAUDE.md` ("Modals and forms"); this spec is where they are first built, and the notes spec reuses them.
- Relevant decisions: ADR 0001 (feature folders, no global store; URL state lives in router search params), ADR 0003 (same-origin `/api`). Vocabulary from `GLOSSARY.md`: **Job Application**, **Applied On**, **Status** and its six values, **Note**, **User**.
