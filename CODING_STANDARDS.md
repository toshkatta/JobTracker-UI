# Coding standards

The rules a review checks a diff against. App-wide behaviour (modals, forms, toasts, loading) is in `docs/ui-behaviour.md`, and the look is in `.scratch/design/spec.md`. Some rules are enforced by tooling, so a review doesn't check them:

- formatting and import order (Prettier, with imports sorted into groups: Node built-ins, packages, `@/` imports, relative imports, CSS last)
- no type assertions except `as const`, no `any`, no non-null `!` and no default exports outside tool config files (oxlint)
- CSS conventions, raw colours, raw size units (except rem in a width media query, a breakpoint) and easing keywords outside the token stylesheet (stylelint)
- properties out of Recess order: position, display, the box, the type, the visuals, then motion (`stylelint-config-recess-order`; `npm run lint:css -- --fix` reorders them)
- flex and grid properties set on `[open]`, which a closing dialog loses while it still shows; of the layout, only `display` belongs there (stylelint)
- boolean names without an `is`/`has`/`can`/`should` prefix, wherever the code shows the value is a boolean (a local oxlint rule in `tools/lint/`)
- a second exported component in one file (a local oxlint rule in `tools/lint/`)
- in `src/`, importing a package that isn't used directly outside its wrapper module, a test tool outside tests, or a package `.oxlintrc.json` doesn't place yet (a local oxlint rule in `tools/lint/`)
- in test files, setup or a helper below the first test (a local oxlint rule in `tools/lint/`)
- in browser tests, `userEvent`'s `copy`, `cut` and `paste`: test files running at the same time share one clipboard. Use `pasteOver` (`src/test/replaceText.ts`) instead (oxlint)
- a character that can't be seen in the source, such as a raw no-break space, instead of a constant from `shared/text/characters.ts` (a local oxlint rule in `tools/lint/`)
- a disable comment that no longer disables anything (oxlint and stylelint)
- in `src/`, local oxlint rules in `tools/lint/` also catch: a helper above its first caller in a module that exports; a `switch` or `else if`; a `read…` or `load…` function that returns a value; a comment longer than two lines
- in `src/`, a `register(…)` below a `<Controller>` in the same component, which a failed validation would focus first (a local oxlint rule in `tools/lint/`). It can't see a `<Controller>` that a child component renders, so a review checks those
- type errors (TypeScript)

**Reporting:** the project owner is experienced with React and TypeScript, and new to TanStack Router, TanStack Query and Zod. Each finding names the rule, quotes the hunk, and gives the *why* in one sentence. A finding about TanStack or Zod also links the page of their docs that explains it.

Where these rules say nothing, follow Robert C. Martin's *Clean Code*. They replace his advice in four places: functions and unions instead of classes and polymorphism; outcome unions instead of exceptions for results a caller must handle; `undefined` for absent values, with TypeScript's null checks making callers handle it (so no rule against returning it); and functions that aim to be small with no length limit, "does one thing" being the test.

## Tickets

- **A departure from a ticket's or the spec's wording carries the User's answer.** A decision in the ticket's `## Comments` that changes what the ticket or spec says, with no quoted answer from the **User**, is a finding (`docs/agents/issue-tracker.md`, "Recording a decision").

## Structure

- **Features follow ADR 0001.** Code lives in `features/<name>/{domain,api,ui}`. Imports flow only `ui → api → domain`, and features reach each other only through their `index.ts`. `routes/` holds thin route modules that compose features.
- **Shared UI knows nothing about the domain.** `shared/ui` holds building blocks with no domain words in them. A feature maps its concepts onto them: the job-applications domain maps each **Status** to a badge tone and icon.
- **No global store.** Server data lives in TanStack Query, list state in router search params, the session in the auth module, and everything else in component state.
- **Small components.** One exported component per file. A component that does two jobs is split in two. There is no line limit; "does one thing" is the test.
- **Named exports only.** Every import of a thing uses the same name, so search and rename find all of them. Tool config files that require a default export are the exception.
- **File names**: components in `PascalCase.tsx` with a matching `PascalCase.module.css`; everything else in `camelCase.ts`. Route files follow TanStack Router's own naming (`__root.tsx`, `$id.tsx`).

## Functional style

- **Entry points first (the stepdown rule).** A module reads top-down: what it exports comes first, and each helper sits below the first function that calls it. Helpers are `function` declarations, which are hoisted, so they can be called above their definition; a `const` arrow function called before its line while the module loads throws. Test files keep their setup and helpers above the tests.
- **`domain` is pure.** No requests, no storage, no reading the clock: a function that needs "now" takes it as an input. Pure code is tested without setup and can't surprise its callers.
- **Effects live at the edges**: requests in `api`, user actions in event handlers, and each browser API in the one shared module that owns it (session, theme, `notify`). Nothing else performs effects.
- **Lookup objects over branching chains.** Choosing a value or a behaviour by a key (an event, an outcome, a **Status**) is an object with one entry per case, checked with `satisfies Record<Key, …>` so the compiler flags a missing or misspelled case, never a `switch` or an `if … else if` chain. A plain `if` for one or two conditions stays an `if`.
- **No mutation.** Functions return new values and never change their arguments or shared data. No classes.
- **One argument.** A function takes at most one positional argument. When it needs more inputs, it takes one object with named fields (`formatDate({ date, timeZone })`), the same way components take props. Callbacks whose shape a library fixes, such as `.map((item, index) => …)`, are exempt.
- **No `useEffect` for derived state, data fetching, or anything an event handler can do.** Compute derived values during render, fetch with TanStack Query, and act in the handler. An effect only syncs with something outside React. The one exception: a component registering itself with a provider above it while it is mounted, as `useUnsavedChangesGuard` does, returning the withdrawal as its cleanup.

## Naming

- **Use the glossary's words.** Domain concepts in code use the terms in `GLOSSARY.md`, never the words it lists under _Avoid_ (`jobApplication`, never `application` or `job`).
- **Functions are `verbNoun` and say what they do**, not what calls them: `saveNote`, `openEditModal`, `formatSalary`. So no `handleSubmit` or `handleClick`. Event props keep React's `onX` (`onSave`), because they name the event.
- **A function that returns a stored or current value starts with `get`** (`getSession`, `getTheme`), and its setter with `set`. `read`, `load` and the like sound like actions that return nothing.
- **Values are nouns named for what they hold**, in the spec's word when it has one: `returnPath`, never `returnTo`.
- **A name follows every use.** A change that reuses a thing beyond what its name says renames it in the same change; a ticket naming the thing to reuse doesn't fix its name (`loginSearchSchema` became `returnPathSearchSchema` once register used it).
- **Components are PascalCase nouns. Hooks are `useX`.**
- **Booleans start with `is`, `has`, `can` or `should`**: `isImportant`, `hasUnsavedChanges`, `canSubmit`, `shouldRetry`.
- **No magic values.** A value with meaning gets a named constant next to its owner: page size, the spinner delay, the **Note** length limit, storage keys, lock and channel names, query keys, the backend's problem titles when app code reads them. Error bodies in test fixtures write their titles as literals instead: the generated schema fixes each one, so a wrong title fails type checking where it is written (see Tests). Text the **User** reads (labels, toast messages) stays inline where it's used. The exception is a sentence `docs/ui-behaviour.md` fixes for the whole app ("Can't reach the server. Check your connection."): it is one constant in `shared/ui/messages.ts`, so every screen says it the same way. Tests still write it as a literal, so they check the wording.

## TypeScript

- **`type`, not `interface`**, except to extend a library's types through module augmentation (TanStack Router's `Register`), which only an interface can do.
- **`satisfies` over a type annotation or an assertion** when checking that a value fits a type without widening it.
- **A boolean for one independent yes/no; a discriminated union for more than two exclusive states, or states that carry different data.** Several booleans that describe one thing allow combinations that can't happen; a union makes them impossible to write.

## Libraries

- **Wrap leaf libraries and browser APIs; use frameworks directly.** A wrapper means a switch rewrites one module, not every caller.
  - **Wrapped**: Sonner (`notify`), react-datepicker (the shared date-time field), date-fns (the app's one set of date functions, `shared/time/instants.ts`), Lucide (one shared icons module that re-exports the icons in use), Base UI (the shared select and tooltip), `openapi-fetch` and `openapi-react-query` (the shared API client), and `localStorage`, Web Locks and `BroadcastChannel` (the module that owns each).
  - **Used directly**: React, TanStack Router, TanStack Query, React Hook Form and Zod. They shape the app's structure, so leaving one would be a rewrite anyway, and a wrapper would hide their docs.
- A feature never imports a wrapped library itself.
- **A new package is placed before it's used**: in `.oxlintrc.json` (`jobtracker/wrapped-libraries`), as used directly, as wrapped with the one module that may import it, or as a test tool. Until then, importing it fails the lint.

## API and data

- **The generated types are the contract.** Responses are used as generated, with no runtime parsing and no hand-written copies of API types.
- **Every request goes through the shared client**, never `fetch` directly.
- **Expected results are returned, not thrown.** A request whose outcome the caller must act on returns a union of outcomes (`'loggedIn' | 'invalidCredentials' | 'failed'`), so the compiler checks every case is handled. Throw only for failures no caller can recover from (an error boundary shows them) and where TanStack Query or Router expects a throw: a `queryFn` that fails, a `redirect()`.
- **Error handling branches on `response.status`**, never on whether `error` is set or on its title (except where a spec says to read the problem title, as with the two 404s on **Note** requests).
- **Queries and mutations live in the feature's `api`**, never inline in a component, in two files per resource:
  - `<resource>Queries.ts` exports one object: an `all()` key that every key of the resource starts with, and one [`queryOptions`](https://tanstack.com/query/latest/docs/framework/react/guides/query-options) function per way of reading it (`jobApplicationQueries.list(params)`, `jobApplicationQueries.detail(id)`). Components and route loaders use these, so the same data always has the same key.
  - `<resource>Mutations.ts` exports one hook per change (`useCreateJobApplication`, `useDeleteJobApplication`). After it succeeds, it [invalidates](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations) through the factory's keys (`jobApplicationQueries.all()`), never through a key written out by hand.
  - A feature with a single query may keep one query-options constant with a named key.
- **A loader that redirects on an answer awaits a fresh one** ([`fetchQuery`](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientfetchquery)). [`ensureQueryData`](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientensurequerydata) returns a cached copy at once, even with `revalidateIfStale`, and the background answer it starts never reaches the loader: a record deleted since the last visit would show stale instead of redirecting.
- **When data changes owner under a page that stays, reset it.** [`resetQueries`](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientresetqueries) empties the data and asks again for what is on screen. [`clear`](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientclear) tells mounted components nothing, so they keep showing the old data; it is for when every page using the data has gone. A navigation to the page already on screen unmounts nothing (the previous **User**'s list stayed after another **User** logged in, fixed in `notes/07`). Reset whatever is cached, not only when the owner's own record is: loaders run in parallel, so a **Job Application** can be cached before its **User** (`auth/12`).
- **Code that turns a failed query into an answer tells a cancelled one apart.** `clear()` or removing the query rejects a `fetchQuery` still waiting, so its `.catch` runs with no answer from the API. [`cancelQueries`](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation) does too when the query has no data yet; when it has, the `fetchQuery` returns that old data as if it were the answer. After the `await`, check that what the question was about still holds, such as the session. In `job-applications/14` an expired session cancelled the check of who had logged in, and its `.catch` treated that as another **User**.
- **Before a forced navigation, cancel what the routes' loaders wait for.** When both pages share a parent route, the next navigation waits on its loader's unanswered request, so one that never settles keeps the page from opening. In `auth/12` a session that ended while `/_session` waited for its **User** never reached the login page. A cancelled `prefetchQuery` lets its loader go on; a cancelled `ensureQueryData` or `fetchQuery` with no data rejects, and a page that shares the loader shows the error screen. For those, give the query its data right after cancelling, or cancel silently and ask again at once (`startCacheOver` in the auth feature).
- **The list's `sort` is sent as one `field,dir` value.** Field and direction as separate items send a query the backend rejects.

## Time

- **Parse API instants with `new Date(iso)`, and compare times, never raw strings.** The backend sends up to microsecond precision, so equal moments can have different strings.
- **Send instants with `toISOString()`.**
- **Parse and format only through `shared/time/instants.ts`**, never with `toLocaleString` or an inline date-fns call: one fixed format everywhere, in the viewer's time zone.
- **A component that shows how long ago something was reads the clock through [`useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore)**, as `useQuietTime` does. The snapshot returns the finished text, never the `Date`, which differs on every read and would render without end. The lint usually refuses `new Date()` in a render; `useState(() => new Date())` passes it but keeps the time of the first render, and React keeps a card mounted through a new sort, so the card would go on showing the old number of days (`job-applications/18`).

## Forms and feedback

- **Forms use React Hook Form with a Zod schema** that mirrors every backend rule, on the shared form behaviour. Backend field errors go through `mapProblemToFormErrors` in `shared/api/problemErrors.ts`.
- **Toasts only through `notify`.**
- **Every button that sends a request is the shared `Button` with `isLoading`.**

## Styling and accessibility

- **Styles are CSS Modules that read tokens.** No raw colours, sizes, radii, shadows or durations in component CSS.
- **The global styles load first**, before the components' styles, in both `main.tsx` and `setupBrowser.ts`, so a component's rule wins over a base rule that is equally specific, in the app as in its tests. They loaded last in the app only, and an outline a component had turned off showed there while no test could see it (found in `design/11`).
- **Features add no visual decisions of their own.** They build screens from the shared building blocks in `shared/ui`; a look a feature needs that no building block has goes into `shared/ui` first.
- **A change to what sits on top is checked by capture**, because no test sees what is drawn during a view transition. When a diff adds or changes a `z-index`, a sticky or fixed position, `isolation` or a `view-transition-name`, the pull request lists the `npm run screenshot` commands run for each layer it can meet: a tooltip (`--hover`), a toast, the page scrolled under it (`--scroll`) and a filter change (`--mid-transition`). In `app-shell/03`, naming the header for view transitions hid the toasts behind it, and the first fix hid them completely; every test passed both times. A review, which can run before there is a pull request, lists each capture the diff needs as a finding, open until the capture has been run: in `job-applications/13` three reviews passed over a missing one.
- **A control whose text changes keeps its width when something stands after it in its row.** It reserves the room of its widest content, as `Button` does for its spinner and `MoreFiltersButton` for its count, or its width is fixed, as a toolbar field's is from 640px up. A review of a diff that reorders controls checks this for each one that now has something after it: in `job-applications/19` "Sort by" moved behind "More filters", and slid 21px sideways whenever a filter was set, though the design spec says the controls never move. Every test passed.
- **Icons come from the shared icons module.** An icon beside text is `aria-hidden`, unless it says something the text doesn't, as the flag on a card does: then it has a name and a tooltip. An icon-only button has an accessible name.
- **Semantic HTML first.** ARIA only when no element does the job.

## Tests

- **Tests drive the app through rendered routes** (the `renderRoute` helper) and assert only what a **User** perceives: roles, names, text, focus, the URL, and the requests that reach the network. They never reach into hooks, components' internals or the query cache. The one exception: a test that needs a page to crash, which only a bug does and no API answer can cause, may `vi.mock` that page's feature index to throw, in a test file of its own (`pageCrash.test.tsx`). A test may press back or forward with `screen.router.history`, as a **User** does, and wait for that navigation with `nextResolvedLocation` (`src/test/navigation.ts`) before asserting the URL: the URL may already hold its expected value before the navigation runs, so a plain poll would prove nothing. A memory history's back skips the router's navigation blocker, so a test of back against the unsaved-changes guard renders with `shouldUseBrowserHistory: true`.
- **Shared test setup may reset module state; test files may not.** Every test file shares one page and one copy of each module, so `src/test/` may reset a module's in-memory state between tests (the session, its start-up refresh) and wait for its in-flight work. That module exports the reset for tests alone and says so in a comment. Test files only drive the app and assert what a **User** perceives.
- **A test helper that finds an element starts with `get`**, as the locator methods do: `getEditModal(screen)`, never `editModal(screen)`, which reads as editing it.
- **Query by role and accessible name.** A test that needs a test id is a sign the markup isn't accessible.
- **Text queries match exactly or look inside a landmark.** `getByText` matches parts of words and ignores case, so "Signed in as ada@example.com" also finds "The API answered: signed in as ada@example.com." Pass `exact: true`, or scope it: `getByRole('banner').getByText(…)`. A closed modal keeps its content in the page, inside the landmark, so on a page with a modal match the landmark's text (`toMatchTextContent`) or query by role, which skips the closed `<dialog>` (found in `job-applications/06`).
- **The API is faked with MSW handlers typed from the generated schema**, so a fake that drifts from the contract fails type checking. Fixtures use the backend's real shapes: UTC `…Z` instants, `salary: null`, problem+json errors. An error body carries the backend's exact `title`, and its `detail` too where the schema fixes it; elsewhere the `detail` follows the format of the schema's example, filled with the fixture's own data (`` `Job application ${id} not found` ``), never a placeholder. A body kept in a constant, or returned by a builder that writes the title once, is written `{…} satisfies components['schemas']['<X>Problem']`, so a wrong literal fails where it is written, not only where it is used.
- **A fixture that more than one test in a file uses is written once**, as a named constant or builder above the tests, and an expected value the code passes through unchanged names that same constant. A change to the backend's wording is then a one-line edit (`failValidation` and `PASSWORD_ERROR` in `problemErrors.test.ts`).
- **Pure `domain` functions get unit tests** in the Node project. Time-dependent ones run under at least two time zones.
- **A browser test of text that depends on the time sets the clock** (`fakeClock({ now })`, `src/test/fakeClock.ts`). On the real clock it passes until the fixture's dates are old enough, then fails on every branch. When a change makes some text depend on the time, search the tests for that text: a card's **Last Updated** was one (`job-applications/18`).
- **Every assertion traces to a requirement** in the ticket, the spec or `docs/ui-behaviour.md`. An assertion with no requirement behind it breaks on harmless changes.
- **Each new behaviour has a test that fails without the change.**
- **A test that something stays hidden waits out the delay that would show it**, then checks: twice the spinner's or tooltip's delay, as `shows no tooltip for a disabled icon-only button` does. Checked any sooner, a spinner or tooltip that shows up late still passes.
- **A key meant for a popup waits until the popup is open.** Escape or an arrow pressed straight after the click that opens a calendar, a select's list or a popover can land before it opens, and acts on what is under it: Escape closed a whole modal on CI's slower machine while the test passed every time locally (`job-applications/06`). Between the click and the key, await the popup being open, such as a select trigger's `aria-expanded` being `true`. A popup that animates out still shows while it closes, so `toBeVisible()` can pass on the closing one; a list reopened right after picking an option waits for the old one to go first (found in the `job-applications/07` retro).
- **A test that a modal or a list stays open checks with `expectStaysOpen`** (`src/test/modals.ts`), which waits out its closing animation first. A closing one shows while it animates out, so `toBeVisible()` straight after Escape, Close or a backdrop click passes even when it closes (found in `job-applications/05`).
- **A test that a modal can't be closed while its action runs checks with `expectCannotClose`** (`src/test/modals.ts`), straight after the press that starts the action. The pressed button gets disabled and drops focus out of the modal, and Chrome can then close the modal on the third Escape. Tests that pressed Escape once, or clicked in the modal first, passed while the modal could still be closed (found in `app-shell/04`).
- **A test that no toast shows checks with `expectNoToast`** (`src/test/toasts.ts`), called once the answer that could raise one has been let in. `notify` holds a toast until the last modal has animated out, so a check straight after a confirmation closes passes with the toast still on its way (found in `notes/03`).
- **A test of an animation records it with `recordAnimations`** (`src/test/animations.ts`) before the press that starts it. One read of `getAnimations()` after the press fails at random on a slow machine, when the animation has already ended (found in `notes/04`). It shows that the animation starts, not that it slides all the way: `npm run screenshot -- --trace-motion` shows that.
- **A test that acts while something animates holds the animation** (`src/test/animations.ts`): `holdClosing` for a modal or a list, which the test then lets finish, and `holdAnimationsAt` for the rest. An action that comes after the animation has ended can pass without checking anything (found in `notes/09`).
- **A test waits on what only the answer can render** before it checks what that answer settles: a card, the empty state's message. What the URL alone renders, such as a control or the applied-filters line, is on screen before any answer arrives, so waiting on it proves nothing and fails at random (`leaves a link past the last page alone when nothing matches`, in `job-applications/03`).
- **A test where the data's owner changes checks the old data has gone**, such as another **User** logging in in another tab: it holds back the new answer, checks the old data is off the screen, then lets the answer in. The URL, the toast and the header's email were all right while the previous **User**'s list still showed (found in `notes/07`).
- **A test that something appears after a delay bounds both sides**: absent when the wait starts, then present within twice the delay, counted from the request reaching the API, not from the render, which also waits for the session. Checking only that it appears passes with any delay; timing from the render fails at random.
- **Something that navigates or sends a request after a delay gets a test that leaves the page before it fires**, with the next page's answer held back (`holdsAnswer`): the old page stays mounted while the next one loads, so a timer cleared only on unmount still fires. With an instant answer, `forgets text still being typed when the User opens a Job Application` passed while the search pulled the **User** back to the list (`job-applications/09`).
- **A test of a search that goes out after something has opened or closed types it with `typeSearchAndHold`** (`src/test/typingPause.ts`), and lets it out once the modal or list is open, or held closing with `holdClosing`. Without the hold, a slow run sent the search first, and the test passed with the behaviour broken (found in the `job-applications/15` retro).
- **A test that has to press something before a delay ends, and doesn't hold that delay, uses `clickAtOnce`** (`src/test/clickAtOnce.ts`). A real click can come too late on a slow machine, and it moves the focus, which can hide a missing reset (`job-applications/09`).
- **A test that changes the list's view twice waits for the first change to be drawn**: for its request, which goes out after the URL changes. When the second change animates too (a search, a filter), it also awaits `waitForViewTransition` (`src/test/animations.ts`). Any sooner fails at random (`job-applications/09`).
- **Test names read as sentences** describing behaviour: `shows the "Note deleted" toast after the delete succeeds`.

## Comments

- **Comments are a necessary evil** (*Clean Code*, ch. 4), and **code explains itself through names.** A comment is only for what the code can't say: the reason for a non-obvious choice, a constraint, a gotcha (such as the accepted backend sort behaviour). If a comment restates the code, or says what a well-named function does, rename something or delete it. Keep a comment short: one or two lines.
- **Comments and docs know the backend only through its API docs and README.** They say what the API answers, never which backend class, setting or test makes it so.
- **A review accounts for every comment.** It quotes each comment the diff adds or moves, and each one beside changed code, and names what that comment says that the code can't: the reason, the constraint or the gotcha. A comment with no answer is a finding. It reads each comment as someone new to the file would: one that needs a second reading is a finding, with a plainer wording ("Takes focus once closed when the **Note**, and so its button, is gone" passed a review, and the **User** had to ask what it meant). It also checks the comment is still true of the code beside it: a comment that a design change left behind ("the last resort for an error no route handles", once every route had its own boundary) is a finding.
