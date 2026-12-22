# 04: Mark a note important

**What to build:** A **User** flags or unflags any **Note** as important with one click, and it changes instantly. There's no success toast, because the toggle changing is the feedback. If saving fails it changes back with an error toast; a **Note** or **Job Application** that no longer exists is handled like it is on delete. The **Note** then shows "updated <time>", because the backend counts any change, the flag included. See the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** 01 (See a job application's notes), 03 (Delete a note), 07 (Hold toasts while a modal is open)

**Status:** ready-for-agent

- [ ] A toggle button on each **Note** exposing its pressed state and naming the **Note** it acts on
- [ ] Clicking sends the whole **Note** with PUT: content unchanged, flag flipped
- [ ] Optimistic: the cached **Note** flips at once (in-flight **Notes** fetches cancelled); on success it is replaced by the **Note** from the response; further clicks on that toggle are ignored until the request settles
- [ ] Other failures flip only that **Note** back, keeping whatever changed meanwhile (decided in 03), and show the error toast "Couldn't update the note. Try again."; a 404 uses the handling from 03; no success toast
- [ ] Route-level browser tests (MSW) cover: the request body (unchanged content, flipped flag); the new state shown before the response arrives; a second click while saving sends nothing; rollback with the error toast; no toast on success; 404 handling
