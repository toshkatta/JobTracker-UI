# 01: See a job application's notes

**What to build:** On a **Job Application**'s detail page, a **User** sees its **Notes** in the area reserved for them, oldest first, with how many there are. Each **Note** shows its text exactly as typed (plain text, line breaks kept), when it was written, and whether it is important. With no **Notes**, an empty state invites them to add one. **Notes** load on their own, so a loading delay or error there never hides the rest of the **Job Application**. See the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** None within this spec (needs job-applications 02, the detail page)

**Status:** done

- [x] A notes feature (ADR 0001) whose section the job-applications detail page renders through the feature's public index
- [x] One query per **Job Application**; **Notes** rendered as a semantic list in the order returned, with a count in the heading
- [x] Content rendered as plain text with whitespace and line breaks preserved
- [x] Each **Note** shows its created time (shared timestamp formatter) and a clearly labelled important marker
- [x] Empty, loading (the shared spinner after about 300 ms), and error-with-retry states scoped to the **Notes** section; load failures never toast
- [x] A 404 on the **Notes** list (titled "Job application not found": the **Job Application** was deleted elsewhere) runs the job-applications not-found redirect: back to the list with the "couldn't find" toast, instead of an endless retry
- [x] Deleting the **Job Application** also removes its **Notes** query from the cache
- [x] Route-level browser tests (MSW) cover: order and count; line breaks kept; markup-like text shown literally; created time; important marker; empty; loading and error-with-retry while the rest of the detail page still shows; delayed spinner; a list 404 redirects to the list with the toast

## Comments

- **The empty state has no action button.** The design spec said an empty state is "an icon, a sentence and an action", but nothing can add a **Note** until 02, whose box sits right below the empty state. Asked what the empty state should hold, the **User** chose "Icon and sentence only (Recommended)". The design spec now says when the action is left out.
- The spec leaves these to the implementer: the important marker is an "Important" badge with a `Flag` icon in a new `accent` badge tone (the spec asks for the accent); the count reads "Notes (2)", and "Notes" alone until they load; the empty state reads "No notes yet. Write down what happened or what to ask next."; the load error reads "Couldn't load the notes."
- The detail page and its **Notes** can both get the 404 at once, on switching back to the tab. The page leaves once, with one toast, and a test covers it.
