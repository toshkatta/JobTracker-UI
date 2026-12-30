# 18: Show which Job Applications have gone quiet

**What to build:** A **Job Application** still waiting for an answer that hasn't been updated for two weeks shows how long ago that was, in orange, so the **User** sees at a glance what to follow up on.

**Blocked by:** 17 (Cards in a row line up)

**Status:** done

## Decisions

- **Which**: **Status** **Applied** or **Interview**, and **Last Updated** at least 14 days (14 × 24 hours) ago. About the same two weeks as the "Over 2 weeks ago" filter, which counts calendar days and so can differ by an hour when the clocks change.
- **What it shows**: "Last Updated" reads "27 days ago" in the orange tone's text colour instead of the date, in whole days, rounded down. The detail page keeps the full date and time.
- **When it is worked out**: whenever the card is drawn. A list left open doesn't count on by itself.
- The list's default order stays newest **Applied On** first. "Sort by" **Last Updated** already puts the quietest first.
- Accepted: a **Note** doesn't move **Last Updated** (glossary), so a **Job Application** with a new **Note** can still show as quiet.

## Written rules this changes

- `.scratch/job-applications/spec.md`, "Formatting" and "Cards": cards show **Last Updated** as a date. Quiet ones now show days.
- `.scratch/design/spec.md`, "Summary card": a value can take a tone. Orange is also the tone of the **Offer** badge; here it is text alone, and an **Offer** never shows as quiet.

## Acceptance criteria

- [x] The rule and its text are a pure function in the feature's domain, with unit tests: 14 days less a minute, exactly 14 days, 15 days less a minute, 15 days; each of the six **Statuses** past two weeks; a **Last Updated** slightly in the future, from a fast server clock
- [x] A quiet card shows "N days ago" in orange; every other card shows the date as before
- [x] The shared summary card takes the tone from the feature and knows nothing about **Statuses** (ADR 0001)
- [x] The orange text is readable on the card in both themes (4.5:1)
- [x] Both specs say so
- [x] Route-level browser test (MSW, fixed clock): a quiet **Applied** card shows the days, a **Rejected** one equally old shows its date

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They agreed to it after seeing a mockup, with the point about **Notes** explained (2026-12-29).

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the two rules the ticket names. Opened:

- `.scratch/job-applications/spec.md`: stories 2, 7, 25, 35 and 79, "Filters", "Sorting UI", "Formatting", "Cards" and "Testing Decisions".
- `.scratch/design/spec.md`: stories 14 and 18, "Font", "Badge tones", "Status mapping", "Badge", "Tone icon", "Card grid", "Summary card", "Style guide page" and "Testing Decisions".
- `docs/ui-behaviour.md`: "Loading" (cards on screen stay, dimmed). Its modals, forms, toasts and routing don't change.
- `CODING_STANDARDS.md`: its rule to parse and format dates only through `shared/time/instants.ts` is read as not covering "27 days ago", which shows no date and which the ticket puts in the feature's domain (Claude's reading).
- `GLOSSARY.md` (**Last Updated**, the **Statuses**) and ADR 0001. ADRs 0002 to 0004 weren't opened: the session, the API's origin, the select and the tooltip don't change. Nor was the notes spec: a **Note** still doesn't move **Last Updated**.

No request is added or changed, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- The lint rules forbid reading the clock while a component renders, and the ticket wants the time worked out whenever the card is drawn. So the card reads it through React's `useSyncExternalStore`, which asks again on every render. Reading it once per card would have kept the old time on a page left open, because a card stays in place through a new sort.
- The style guide's second summary card shows a value in the orange tone.

The orange text measured 5.95:1 on the card in the light theme and 10.23:1 in the dark one (2026-12-30).
