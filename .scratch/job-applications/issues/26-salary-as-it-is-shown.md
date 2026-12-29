# 26: The salary field takes what the cards show

**What to build:** A salary copied from a card can be pasted into the form, and the form says what the number means: gross per year.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Today

Tried in the running app (2026-12-30): cards show "55 000", but `55 000`, with a normal or a no-break space, `55,000`, `55.000` and `€55000` are all refused with "Enter a whole number of euros, or leave it empty." The hint, "Optional, in whole euros.", doesn't say per month or per year, so the two can be mixed, and sorting and filtering by salary compare them.

## Decisions

- Spaces and no-break spaces are ignored, and so is one € before or after the number.
- Points or commas are ignored when one to three digits stand before the first and exactly three after each: `55.000`, `1,250,000`. Refused: two kinds of separator in one number, a space included (`1 250.000`), `55.5`, `55000.00`, `55000.000`, `.500`, `55k`, `-5` and only "€".
- The hint reads "Optional, gross per year, in whole euros." It is a convention for the **User**: nothing is converted, and salaries already saved stay as they are.

## Written rules this changes

- `.scratch/job-applications/spec.md`, "Formatting" and "Form": a salary is in euros; it is now also gross per year, and the form reads grouped digits.

## Acceptance criteria

- [ ] The form and both ends of the salary filter read a salary as decided
- [ ] Every amount the app shows can be pasted back and gives the same number, the narrow no-break space other sites use included
- [ ] The limit and its message stay; the filter's pill and the URL hold the plain number
- [ ] The hint fits at 350px, on two lines if it must
- [ ] The spec says so
- [ ] Unit tests: each accepted and refused form above, empty, only spaces, only "€", 0, the limit and one past it
- [ ] Route-level browser test (MSW): `55 000` is sent as 55000 from the form and from the filter

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. They chose gross per year (2026-12-30).
