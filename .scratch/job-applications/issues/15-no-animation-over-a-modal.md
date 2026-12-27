# 15: The list never animates over a modal

**What to build:** A filter change skips its animation while a `Modal` or `Drawer` is on screen: open, or still animating out. A search also skips it while the Status or the "Sort by" list is open or closing. One shared check answers for the modals, so one added later is covered without the list knowing about it. A search that goes out on its own also leaves the menu drawer open. See `.scratch/design/spec.md` ("Filter changes") and `docs/ui-behaviour.md` ("Modals").

**Blocked by:** 10 (Filter the list by when it was applied for, in a filters modal)

**Status:** done

## Today

A filter change's view transition draws the cards over whatever is on top of the page. `JobApplicationListPage` turns it off for a search by looking at its own two modals' open state. Known cases that leaves, each run on `46a57b3` by typing a search and then, before its 400 ms pause ended:

- pressing "More filters", then Cancel: the animation starts while the filters modal fades out (browser test)
- pressing "New job application", then Cancel: the same with the create modal (browser test)
- opening the menu drawer, at a phone's width: the animation starts with the drawer on screen, and the search closes the drawer that was just opened (browser test)
- opening the Status list: the cards are drawn over it (`npm run screenshot -- / --demo --fill "Search=stripe" --click "button:Status" --mid-transition`)

From reading the code only: the "Sort by" list is the same, and so are a Status change, a pill's ✕ and "Clear filters" pressed while a modal fades out, since they always animate.

`notify` already knows when a modal is open or closing: every `Modal` and `Drawer` holds the toasts from when it opens until its closing animation has finished. The Status and "Sort by" lists are popups, not modals, and hold none.

## Written rules this changes

- `.scratch/design/spec.md`, "Filter changes": the exception for a search that goes out while the filters or the create modal is open becomes the one under "What to build". The filters modal's Apply falls under it. A Status change made in the Status list animates as it does now, though its list is closing.
- `docs/ui-behaviour.md`, "Modals": any page change closes the menu drawer. A search that goes out on its own no longer does.

## Acceptance criteria

- [x] One shared check says whether a `Modal` or `Drawer` is on screen, from opening until the closing animation has finished. Toasts and filter changes both use it
- [x] A search, a Status change, a removed pill, "Clear filters" and the filters modal's Apply each change the list at once, and animate only when no `Modal` or `Drawer` is on screen
- [x] A search doesn't animate while the Status or the "Sort by" list is open or closing. An open list stays open, the Status list with its ticks
- [x] A search that goes out on its own leaves the menu drawer open. Any other page change still closes it
- [x] A modal opened while a filter change is animating is never covered by the cards. Capture it first: if they cover it today, opening a modal ends the animation, with a route test for it; if not, record that under "Comments"
- [x] The list page no longer looks at its own modals' open state to decide this
- [x] The design spec's "Filter changes" and `docs/ui-behaviour.md`, "Modals", say so
- [x] Route-level browser tests (MSW), each checking that the request goes out and whether a view transition starts: a search in each of the four cases under "Today", and with the "Sort by" list open, starts none; the drawer and the Status list stay open; a removed pill and "Clear filters" pressed while the filters modal closes (`holdClosing`) start none (a Status change goes through the same code, and its list takes longer to use than a modal takes to close); a search with nothing on top still animates, and so does the first one after a modal has finished closing; back still closes the drawer

## Comments

From the retro after `job-applications/10` (2026-12-26). The **User**: "5 as a separate ticket".

Asked whether the menu should stay open when a search goes out just after it was opened, with "yes, since you didn't ask to go anywhere" as the recommendation: "about your question I agree with your recommendation".

Two questions asked in the retro's pull request, each with "yes" recommended, and the **User**'s answer, "yes to both":

- Should a search that goes out while the Status or the "Sort by" list is open skip the animation, as for a modal?
- A modal opened while a filter change is already animating may be covered by the cards until the animation ends (not tried). If it is, should opening the modal end the animation?

From implementing it (2026-12-27):

- A modal opened while a filter change is animating was covered, captured on `df6156d` with the animation stopped 100 ms in: the cards were drawn over the filters modal and the menu drawer. Opening one now ends the animation.
- "back still closes the drawer" is `menuDrawer.test.tsx`'s `closes when back leaves the page under it`, which passed before the change too: it guards against leaving the drawer open on more than a search.
