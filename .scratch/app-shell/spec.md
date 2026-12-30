# App shell: the protected header and the browser tab

Status: done

## Problem Statement

On a phone, the header cuts the **User**'s email off until it no longer shows. On every screen size, the header scrolls away with the page, so reaching the theme toggle or Log out means scrolling back up. The app name looks like the usual way home but does nothing when pressed.

## Solution

The header stays at the top of the window on every page after login, its app mark and name lead home, and it shows the email on its own, cut off only when it truly doesn't fit, with the full address on hover. Below 768px, the email, the theme toggle and Log out move into a menu drawer that slides in from the right, where the email always shows in full.

## Decisions

Settled in a grilling session on 2026-12-15.

- **Sticky, one line**: the header sticks to the top of the window on every page inside the protected layout, with its solid surface and bottom border over the content scrolling under it. It is always one line at today's height: the email never wraps. The detail page's sticky details panel sits just below the header instead of 24px from the window's top.
- **The app name is a link**: the app mark and "JobTracker" together are one link to `/`, the list's default view, named "JobTracker". It stays a link on home too. It goes through the unsaved-changes guard like any in-app link once `job-applications/07` builds it.
- **Email only**: the header shows the email without "Signed in as", which stays as visually hidden text for screen readers, through a shared `VisuallyHidden` building block (the euro amount's hidden "€" moves onto it). An email that doesn't fit is cut off with an ellipsis and shows in full in the shared tooltip on hover; one that fits has no tooltip. Hover only, because plain text can't take keyboard focus; screen readers read the whole email anyway. This changes the design spec's tooltip rule, which allows tooltips only on icon-only buttons.
- **Menu drawer below 768px**: a new breakpoint, the header's own, chosen because a typical email (about 28 characters) fits on one line from there and phones held sideways get the menu too. Below it, the header shows the app name and an icon-only `Menu` button named "Open menu". It opens a drawer from the right holding, from the top: a small muted "Signed in as" label over the full email, which wraps there; the theme toggle as a full-width row with its icon and label ("Dark theme" / "Light theme"); and "Log out" as a full-width row. A close button ("Close menu", X) sits in its top corner. "Drawer" is the shared building block's name (`shared/ui`); "menu" is what the **User** reads. "Side panel" already names the detail page's details panel.
- **The drawer follows the modal rules** (`docs/ui-behaviour.md`, "Modals"), on the shared dialog and backdrop `job-applications/04` builds, with these differences: it slides in from the right and out again (a plain fade with `prefers-reduced-motion`); clicking the backdrop closes it, because it holds no form to lose; like every modal, it isn't kept in the URL. Focus moves to the close button and returns to the menu button. Escape and the close button close it. The theme toggle keeps it open, so the theme change shows behind it. Widening the window past 768px while it is open closes it, and focus goes to the home link, because the menu button is hidden by then. Any page change, such as the back button's, closes it too: the header stays mounted between pages, so the drawer would stay over the new one. A search that goes out on its own is the exception (`job-applications/15`). The two rows are ghost buttons with their labels aligned to the left.
- **Log out from the drawer**: the drawer stays open while logging out, the button showing its spinner, and Escape, the close button and a click on the backdrop do nothing until the answer comes. On success the **User** lands on login and the drawer goes with the page. On failure the drawer closes first, then the existing "Couldn't log out. Try again." toast shows: a toast can't show while the drawer is open, because the drawer sits in the browser's top layer above it.
- **Tab icon** (`app-shell/06`): the app mark, the briefcase on the pine green square, as one SVG for both themes, readable at 16px on a light and a dark tab bar. Its lines are drawn for that size, thicker and larger in the square than in the app mark on the page.
- **Tab title** (`app-shell/06`): login is "Log in · JobTracker", register "Create an account · JobTracker", the list "Job applications · JobTracker", and a **Job Application** "{position} at {company} · JobTracker", which follows an edit once it is saved. While a **Job Application** loads or when it can't be loaded, during the start-up check, on the error screen and on the style guide it is "JobTracker" alone. The title belongs to the page on screen: while the next page loads, the old one keeps its title. Once a logout or an expired session has led to login, no company stays in the tab, though the browser's history keeps the titles of the pages visited. Nor does Back or Forward bring one back: Chrome would show the title that history entry last had, so the app gives it the title of the page on screen. Filters, page numbers and modals don't change it.
- **Order**: `03` (sticky header, home link, email only with its tooltip) needs nothing else and comes first; until `04` (the drawer) lands after `job-applications/04`, phones keep today's cut-off email.

## Out of Scope

- A footer.
- Anything in the drawer beyond the email, the theme toggle and Log out.
