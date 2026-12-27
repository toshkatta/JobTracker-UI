# 12: Filter the list by salary

**What to build:** The "Filters" modal gets a salary range: a minimum and a maximum in whole euros, either optional. **Job Applications** without a salary drop out as soon as either is set, and the field's hint says so. See the parent spec, `.scratch/job-applications/spec.md` (story 80, "List URL state", "Filters").

**Blocked by:** 10 (Filter the list by when it was applied for, in a filters modal)

**Status:** done

## The API

`salaryMin` and `salaryMax` are whole numbers, 0 or more, both inclusive; with either set, a **Job Application** without a salary never matches; a minimum above the maximum answers 400; equal ends match that salary alone (its OpenAPI document). Checked against the running API with the demo account (2026-12-15): `salaryMin=80000` answers 12. The UI never sends a minimum above the maximum, so that 400 isn't reachable; failure outcome as in 10.

## Acceptance criteria

- [x] A "Salary" group in the modal, after the ranges, with "Minimum" and "Maximum" number fields in whole euros, using the form's salary field limits (0 up to its upper bound), and the hint "Job applications without a salary are left out once either is set."
- [x] A minimum above the maximum keeps the modal open with "Must be at least the minimum." under "Maximum"; equal is allowed; 0 is a real minimum
- [x] The list search schema reads `salaryMin` and `salaryMax`: whole numbers from 0 to the form's upper bound, each dropping out otherwise (negative, fractional, text, too large); a minimum above the maximum drops both. Unit tests for 0, the upper bound and one past it, and each fallback
- [x] A "Salary:" pill, neutral tone: "€60 000 – €80 000", "at least €60 000" or "at most €80 000", in the app's salary format; the button counts it
- [x] Route-level browser tests (MSW): applying a range updates the URL and the request; a minimum alone sends only `salaryMin`; a minimum above the maximum keeps the modal open; a deep link renders that view; the pill's ✕ removes it

## Comments

Decided with the **User** while planning the list's other filters (2026-12-15):

- A salary range, two whole-euro fields with the hint: "yes to all of them".
- Refused in the form as well as by the API: "it's a good idea to check ourselves as well".

Left open by the ticket and the spec, and chosen while building (2026-12-27):

- The fields carry the `Euro` icon, as the form's salary field does, and refuse the same input with the same messages.
- The error under "Maximum" goes as soon as either field is corrected, after a refused Apply.
- The group's frame is the date-time range field's, shared as the design spec's range fieldset.
- A minimum that isn't a salary, such as one past the upper bound, shows only its own error, not also the maximum's.

From the **User**, during the review of the pull request (2026-12-27), asked whether "Must be at least the minimum" should end with a full stop, as the app's other errors do: "yes, add the full stop". The criterion above now has it.
