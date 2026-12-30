# 06: The browser tab says what it is

**What to build:** The tab has the app's icon and names the page, so the **User** finds it among others and in the history.

**Blocked by:** None (can start immediately)

**Status:** done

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

- [x] The icon in development and in a production build, readable at 16px on a light and a dark tab bar
- [x] The titles as decided. An edit that changes the company or the position changes the title too
- [x] After a logout or an expired session the title is the login page's: no company stays in the tab
- [x] The titles also change in the running app, where `index.html` has a title of its own and the browser uses the first one. Checked there, because route tests don't load that file
- [x] A modal doesn't change the title
- [x] The spec says so
- [x] Route-level browser tests (MSW): each row of the table; the title after an edit and after a logout

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.

The **User** decided that a **Job Application**'s title names the position and the company, although it stays in the browser's history after a logout (2026-12-30).

**Compared with the written rules before coding (2026-12-30):** no conflicts.

- `.scratch/app-shell/spec.md`: all of it. It says nothing about the tab.
- `.scratch/design/spec.md`: "Icons", which is about icons on the page, the accent colours and "Auth pages" (the app mark).
- `.scratch/auth/spec.md`: "Ending a session" and "Register flow".
- `.scratch/job-applications/spec.md`: "After mutations", "Detail page" and "States".
- `docs/ui-behaviour.md`: "Modals", "Loading" and "Routing".
- `CODING_STANDARDS.md`: all of it. "Effects live at the edges" puts the title in one shared module, and "No `useEffect`…" allows an effect that syncs with something outside React.
- The ADRs were left out after reading their titles: feature folders, the session's tokens, the same-origin API and Base UI.

**Choices Claude made while implementing (2026-12-30), not the User's:**

- The briefcase in the icon is drawn again instead of copied from the app mark. At 16px the app mark's own drawing blurs, and its briefcase would be 8px wide. Five versions were compared at that size on four tab bar colours, from white to near black. The new one leaves out the dot in the middle.
- When the page changes to another **Job Application** that loads slowly, the title goes to "JobTracker" with the spinner, not before, as the spinner is then the page on screen.

**Found by the code review and fixed (2026-12-30):** after a logout, Back leads to login again, but Chrome showed the company in the tab. It shows the title a history entry last had, while `document.title` still says "Log in · JobTracker". Now every Back or Forward puts the title of the page on screen in the tab. That entry's name in the browser's history becomes the login page's too. The same line keeps the title while "Discard changes?" is open after Back; the entry behind the question then takes the **Job Application**'s title until it is next opened. Route tests can't see what Chrome shows, so `e2e/tabTitle.spec.ts` reads it from the browser itself.
