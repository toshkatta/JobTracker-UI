# 03: A header that stays on top and leads home

**What to build:** The protected header sticks to the top of the window while the page scrolls, its app mark and name are one link home, and it shows the **User**'s email on its own, with the full address in a tooltip when it's cut off. See the spec, `.scratch/app-shell/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] The header sticks to the top of the window on every page inside the protected layout, at its current one-line height, its surface and border over the content scrolling under it
- [ ] The detail page's sticky details panel stays in view just below the header, not under it
- [ ] The app mark and "JobTracker" are one link to `/`, named "JobTracker", on every page including home
- [ ] The header shows the email alone; "Signed in as" is visually hidden text before it, through a new shared `VisuallyHidden` in `shared/ui`, which the euro amount's hidden "€" moves onto
- [ ] An email cut off with an ellipsis shows in full in the shared tooltip on hover; an email that fits shows no tooltip. Whether it is cut off is checked again whenever the header's width changes
- [ ] The design spec's tooltip rule (`.scratch/design/spec.md`, "Tooltip") adds tooltips on text cut off with an ellipsis, on hover only, showing the text in full; its "Protected header" line says the email shows alone
- [ ] Both themes checked with `npm run screenshot`, including `--width 375` and a page long enough to scroll

## Failure outcomes

No new requests: Log out and the theme toggle keep their current outcomes.

## Required tests

Route-level browser tests (MSW), each produced by rendering a protected page:

- The header stays in view after the page scrolls: render the list with enough **Job Applications** to scroll, scroll to the bottom, and the banner is still within the window
- The app name link leads home from the detail page, and is named "JobTracker"
- The banner reads "Signed in as {email}" to assistive technology (its accessible text) while "Signed in as" isn't visible
- At a 768px window (`page.viewport` from `vitest/browser`; the narrowest width where `04` still shows the email in the header), a 100-character email shows the tooltip with the full email on hover; a short one shows none, waiting out twice the tooltip's delay (`CODING_STANDARDS.md`, "Tests")
- The euro amount still reads "€55 000" on the list's cards (the existing test, unchanged)
