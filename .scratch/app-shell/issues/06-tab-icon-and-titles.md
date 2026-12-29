# 06: The browser tab says what it is

**What to build:** The tab has the app's icon and names the page, so the **User** finds it among others and in the history.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Today

Seen in the running app (2026-12-30): there is no icon (`/favicon.ico` answers 404), and every page is called "JobTracker".

## Decisions

- The icon is the app mark: the briefcase on the pine green square, as an SVG. One version for both themes.

| Page | Title |
| ---- | ----- |
| Login | Log in · JobTracker |
| Register | Create an account · JobTracker |
| The list | Job applications · JobTracker |
| A **Job Application** | {position} at {company} · JobTracker |
| The same while it loads or when it can't be loaded, the start-up check, the error screen, the style guide | JobTracker |

- The title belongs to the page on screen: while the next page loads, the old one keeps its title.
- Filters and page numbers aren't in the title.

## Written rules this changes

- None. The app-shell spec gets both added.

## Acceptance criteria

- [ ] The icon in development and in a production build, readable at 16px on a light and a dark tab bar
- [ ] The titles as decided. An edit that changes the company or the position changes the title too
- [ ] After a logout or an expired session the title is the login page's: no company stays in the tab
- [ ] The titles also change in the running app, where `index.html` has a title of its own and the browser uses the first one. Checked there, because route tests don't load that file
- [ ] A modal doesn't change the title
- [ ] The spec says so
- [ ] Route-level browser tests (MSW): each row of the table; the title after an edit and after a logout

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.

The **User** decided that a **Job Application**'s title names the position and the company, although it stays in the browser's history after a logout (2026-12-30).
