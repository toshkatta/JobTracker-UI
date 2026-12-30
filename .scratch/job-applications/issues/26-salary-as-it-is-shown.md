# 26: The salary field takes what the cards show

**What to build:** A salary copied from a card can be pasted into the form, and the form says what the number means: gross per year.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Tried in the running app (2026-12-30): cards show "55 000", but `55 000`, with a normal or a no-break space, `55,000`, `55.000` and `€55000` are all refused with "Enter a whole number of euros, or leave it empty." The hint, "Optional, in whole euros.", doesn't say per month or per year, so the two can be mixed, and sorting and filtering by salary compare them.

## Decisions

- Spaces and no-break spaces are ignored, and so is one € before or after the number.
- Points or commas are ignored when one to three digits stand before the first and exactly three after each: `55.000`, `1,250,000`. Refused: two kinds of separator in one number, a space included (`1 250.000`), `55.5`, `55000.00`, `55000.000`, `.500`, `55k`, `-5` and only "€".
- The hint reads "Optional, gross per year, in whole euros." It is a convention for the **User**: nothing is converted, and salaries already saved stay as they are.

## Written rules this changes

- `.scratch/job-applications/spec.md`, "Formatting" and "Form": a salary is in euros; it is now also gross per year, and the form reads grouped digits.

## Acceptance criteria

- [x] The form and both ends of the salary filter read a salary as decided
- [x] Every amount the app shows can be pasted back and gives the same number, the narrow no-break space other sites use included
- [x] The limit and its message stay; the filter's pill and the URL hold the plain number
- [x] The hint fits at 350px, on two lines if it must
- [x] The spec says so
- [x] Unit tests: each accepted and refused form above, empty, only spaces, only "€", 0, the limit and one past it
- [x] Route-level browser test (MSW): `55 000` is sent as 55000 from the form and from the filter

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. They chose gross per year (2026-12-30).

Sends no new kind of request, so its failure outcomes stay as they were.

Compared with the written rules before coding (Claude, 2026-12-30), no conflicts beyond the two sections this ticket names. The spec's "Filters" now says how its salary is read too.

- `.scratch/job-applications/spec.md`: "List URL state", "Filters", "Formatting", "Form", and stories 22, 23, 32 and 80.
- `.scratch/design/spec.md`: "Range fieldset" and "Euro amount".
- `docs/ui-behaviour.md`: "Forms" (every way to fill a field, unsaved changes, full stops).
- `CODING_STANDARDS.md`: "Functional style", "Naming", "Tests". `GLOSSARY.md` has no entry for a salary.
- ADR 0001 (feature folders) and 0004 (Base UI) hold nothing on amounts. 0002 and 0003 (the session, the API's origin) weren't opened: no request changes.

Run in the app (2026-12-30): an amount copied from a detail page reaches the field as `110 000`, or as `€ 110 000` when its hidden € is selected too, and both are sent as 110000.

Chosen by Claude while implementing, during a run without the **User**:

- Spaces are ignored wherever they stand between digits, even unevenly, since the decision sets no pattern for them. Spaces around the € and at the ends are no separator, so `55.000 €` is read.
- `0.500` is read as 500: it fits the decided pattern of groups.
- Text stays in the field as typed or pasted. It isn't rewritten on leaving the field, as a date's is.
- Unsaved changes are still judged by the text, as they are for the other text fields. Pasting `55 000` over a saved 55000 therefore counts as a change, and saving it moves **Last Updated** (run in the app: the request goes out). The **User** agreed (2026-12-30).
