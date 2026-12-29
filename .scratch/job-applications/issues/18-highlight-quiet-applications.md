# 18: Show which Job Applications have gone quiet

**What to build:** A **Job Application** still waiting for an answer that hasn't been updated for two weeks shows how long ago that was, in orange, so the **User** sees at a glance what to follow up on.

**Blocked by:** 17 (Cards in a row line up)

**Status:** ready-for-agent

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

- [ ] The rule and its text are a pure function in the feature's domain, with unit tests: 14 days less a minute, exactly 14 days, 15 days less a minute, 15 days; each of the six **Statuses** past two weeks; a **Last Updated** slightly in the future, from a fast server clock
- [ ] A quiet card shows "N days ago" in orange; every other card shows the date as before
- [ ] The shared summary card takes the tone from the feature and knows nothing about **Statuses** (ADR 0001)
- [ ] The orange text is readable on the card in both themes (4.5:1)
- [ ] Both specs say so
- [ ] Route-level browser test (MSW, fixed clock): a quiet **Applied** card shows the days, a **Rejected** one equally old shows its date

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They agreed to it after seeing a mockup, with the point about **Notes** explained (2026-12-29).
