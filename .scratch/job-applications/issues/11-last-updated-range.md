# 11: Filter the list by when it was last updated

**What to build:** The "Filters" modal gets a **Last Updated** range beside **Applied On**, with presets for finding **Job Applications** that have gone stale ("Over 2 weeks ago"). It works like the **Applied On** range in every other way. See the parent spec, `.scratch/job-applications/spec.md` (story 79, "List URL state", "Filters").

**Blocked by:** 10 (Filter the list by when it was applied for, in a filters modal)

**Status:** done

## The API

`updatedAtFrom` (inclusive) and `updatedAtBefore` (exclusive) behave like the **Applied On** pair. **Last Updated** moves only when the **Job Application**'s own details are saved, never for its **Notes** (`GLOSSARY.md`; the API documents it). Failure outcome as in 10.

## Acceptance criteria

- [x] A **Last Updated** range field in the modal, after **Applied On**, with the presets "Over a week ago", "Over 2 weeks ago" and "Over a month ago"
- [x] The list search schema reads `updated` (`over-1-week`, `over-2-weeks`, `over-1-month`) or `updatedFrom`/`updatedTo`, with the same fallbacks as `applied`. Unit tests for each
- [x] The request: a preset sends only `updatedAtBefore`, as now minus 7 days, 14 days or 1 calendar month, to the minute, worked out when the list loads; custom ends as in 10
- [x] A "Last Updated:" pill, as in 10; the button counts it
- [x] Route-level browser tests (MSW): applying a range and applying a preset (with a fixed clock) update the URL and the request; a deep link renders that view; the pill's ✕ removes it

## Comments

Decided with the **User** while planning the list's other filters (2026-12-15):

- A **Last Updated** range, for finding **Job Applications** gone stale: "yes to all of them".
- Its meaning: "adopt the backend specification", so a **Note** doesn't move it; recorded in `GLOSSARY.md`.
- The presets: "yes to all of them".

From the **User**, during the review of the pull request (2026-12-27), about modals on a screen about 350px wide:

- "when the buttons start to drop on a second line to switch to one button per row", for "the buttons at the bottom of the modal and the time range buttons". Built as the design spec's button row, which every modal's buttons use. It goes by whether the buttons fit, not by the window's width.
- "we need a clearer separation between the filters for apllied on and last updated, can you figure something out?" The agent chose a thin line between two filters, with more space around it.

To two questions, each with the agent's recommendation, "go with your recommendations":

- The **Last Updated** presets, first planned as "More than a week ago", "More than 2 weeks ago" and "More than a month ago", didn't fit on one line in the modal on a wide screen, so they were one per row there. They are shortened to "Over …". That alone was still about 15px too wide, so the agent also took the presets' side padding from 12px to 8px, in both ranges.
- The design spec said tests never assert on "pixel measurements, except one check that a loading button keeps its width". The button row's tests compare the buttons' positions and widths, because nothing else a **User** perceives tells a stacked row from a wrapped one. The rule now allows it.
