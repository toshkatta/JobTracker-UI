# 11: Filter the list by when it was last updated

**What to build:** The "Filters" modal gets a **Last Updated** range beside **Applied On**, with presets for finding **Job Applications** that have gone stale ("More than 2 weeks ago"). It works like the **Applied On** range in every other way. See the parent spec, `.scratch/job-applications/spec.md` (story 79, "List URL state", "Filters").

**Blocked by:** 10 (Filter the list by when it was applied for, in a filters modal)

**Status:** ready-for-agent

## The API

`updatedAtFrom` (inclusive) and `updatedAtBefore` (exclusive) behave like the **Applied On** pair. **Last Updated** moves only when the **Job Application**'s own details are saved, never for its **Notes** (`GLOSSARY.md`; the API documents it). Failure outcome as in 10.

## Acceptance criteria

- [ ] A **Last Updated** range field in the modal, after **Applied On**, with the presets "More than a week ago", "More than 2 weeks ago" and "More than a month ago"
- [ ] The list search schema reads `updated` (`over-1-week`, `over-2-weeks`, `over-1-month`) or `updatedFrom`/`updatedTo`, with the same fallbacks as `applied`. Unit tests for each
- [ ] The request: a preset sends only `updatedAtBefore`, as now minus 7 days, 14 days or 1 calendar month, to the minute, worked out when the list loads; custom ends as in 10
- [ ] A "Last Updated:" pill, as in 10; the button counts it
- [ ] Route-level browser tests (MSW): applying a range and applying a preset (with a fixed clock) update the URL and the request; a deep link renders that view; the pill's ✕ removes it

## Comments

Decided with the **User** while planning the list's other filters (2026-12-15):

- A **Last Updated** range, for finding **Job Applications** gone stale: "yes to all of them".
- Its meaning: "adopt the backend specification", so a **Note** doesn't move it; recorded in `GLOSSARY.md`.
- The presets: "yes to all of them".
