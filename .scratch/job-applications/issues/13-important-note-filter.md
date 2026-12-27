# 13: Filter the list to Job Applications with an important Note

**What to build:** The "Filters" modal gets a "Has an important note" checkbox. Ticked and applied, the list shows only the **Job Applications** with at least one **Note** flagged important. See the parent spec, `.scratch/job-applications/spec.md` (story 81, "List URL state", "Filters").

**Blocked by:** 10 (Filter the list by when it was applied for, in a filters modal), `notes/04` (Mark a note important)

**Status:** done

## The API

`hasImportantNote=true` returns the **Job Applications** with at least one important **Note**; `false` returns the rest, which the UI doesn't offer (its OpenAPI document). Checked against the running API with the demo account (2026-12-15): `true` answers 5. Failure outcome as in 10.

## Acceptance criteria

- [x] The shared `Checkbox` "Has an important note" last in the modal
- [x] The list search schema reads `important=true`; any other value drops out. The request sends `hasImportantNote=true` only when it's set. Unit tests for `true`, `false` and anything else
- [x] A "Has an important note" pill on its own, neutral tone, with no group name; the button counts it
- [x] Route-level browser tests (MSW): ticking and applying updates the URL and the request; a deep link renders that view; the pill's ✕ removes it

## Comments

Decided with the **User** while planning the list's other filters (2026-12-15):

- The filter waits for the **Notes** spec to ship the important flag, and offers only `true`: "yes to all of them".

Asked while building (2026-12-27), since the design spec's "Applied filters" gave every group of pills a name and this ticket didn't name that rule. The **User** chose "No name, update the rule", so that rule now excepts a yes/no filter, whose one pill says it all.

Left open by the ticket and the spec, and chosen while building (2026-12-27):

- The pill has no icon, as the other filters from the modal have none.
- The style guide's applied-filters line gets a yes/no filter, "On sale", to show a pill without a group name.
