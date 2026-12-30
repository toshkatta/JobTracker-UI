# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `.scratch/`.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`
- Implementation issues are one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- Triage state is recorded as a status line near the top of each file: `**Status:** <role>` in an issue file, `Status: <role>` in a spec (see `triage-labels.md` for the role strings)
- Comments and conversation history append to the bottom of the file under a `## Comments` heading
- A ticket knows the backend only through what it publishes: its API docs (and the `schema.d.ts` generated from them), what the running API answers, and its README. It never names the backend's classes, files, settings, tests or tickets; a change the ticket waits for is written as the API behaviour it needs ("the API counts password length in characters")

## Starting a ticket

A ticket is implemented through `/mattpocock-skills:implement @<ticket path>`, which only the **User** can start. When they ask for a ticket any other way ("yes", "do the next one"), give them that line to type, and write the first code once the skill has loaded. In `notes/03` the agent coded on a "yes", and the **User** had the ticket redone from scratch.

Before the first line of code, open the written rules that touch the ticket (the documents "Decisions that change a written rule" lists, and the parent spec), then compare every acceptance criterion with them. Search them, `CODING_STANDARDS.md` and `docs/testing.md` included, for the things the ticket adds or changes ("icon", "tooltip", "reload"): in `job-applications/24` a rule that hides every icon beside text from screen readers was missed until the review, though the ticket gave its icon a name. Then tell the **User** the result. Quote each criterion that conflicts with a rule the ticket doesn't name beside that rule, and wait for their answer before coding that criterion. With none, say "no conflicts". In `app-shell/03` the agent saw that the home link broke the design spec's filter-change rule, built it, and asked afterwards. Conflicts or not, record the comparison under the ticket's `## Comments`: each document opened with the sections that apply, and each one left out with why, so that a review can check it. In `auth/13` the **User** was told the ADRs had been compared, and none had been opened.

## Done, blockers and reopening

A local file has nothing that closes it, so its `Status:` line does the job:

- **Done**: a ticket is done when the pull request that implements it merges to `main`. Set `Status: done` on that branch, `<feature-slug>/<NN>-<slug>`, before opening its pull request. When every ticket in a feature is `done`, set the spec's `Status:` to `done` too; finished specs stay as a record. `npm run check:ticket` checks both, and CI runs it on every pull request.
- **Ticking a criterion**: tick it when the code meets it as worded, in every case you know of. With a known exception it stays unticked, and the exception is an open question under `## Comments`, until the **User** has answered. In `notes/08` the agent ticked one and wrote its exception down as settled.
- **Blocked by**: list tickets in the same feature by number (`03`) and tickets in another feature as `<feature-slug>/NN` (`design/06`), each followed by its title in parentheses. A ticket is unblocked when every ticket it lists is `done`.
- **Reopening**: when the **User** changes their mind about something done, set the ticket's `Status:` back to `needs-triage`, or `ready-for-agent` if the change is already clear, and append what changed and why under `## Comments`. Reopen its spec the same way. A change too big to fit the old ticket becomes a new ticket instead, and the old one stays `done`.

## Reviewing a ticket

A code review leaves out `.scratch`, so a ticket a branch adds, or whose open questions or acceptance criteria it rewrites, gets a review of its own, on a `plan/…` branch too, before its open questions go to the **User** and before `gh pr create`: one read-only agent checks it against its spec, `docs/ui-behaviour.md`, this file and the code. It reports false claims about today's code or the specs, written rules the ticket changes without naming, and gaps in the "Failure outcomes" table: a ticket that needs one and has none, a request without a row, a cell that is empty or wrong. In `notes/08` this found about ten gaps in a new ticket, which was reviewed only because it shared a branch with code. In `auth/12` the review came after the **User**'s answers, found more questions each time, and they answered in four rounds.

## Claims and questions

A claim about how the app behaves, or what a test shows, anywhere in a pull request, a ticket or a message to the **User**, is run before it is stated: a test, a screenshot, or watching the page. "From reading the code" is only for what neither a test nor the running page can produce; a throwaway test takes under a minute. In `notes/07` a claim labelled that way was wrong. In `job-applications/06` a gap read from the code went into the pull request as fact, and the **User** chose a fix for it; run, the gap wasn't there. A claim that something lasts until X comes from a run that goes past X: in `auth/13` the **User** was told another **User**'s data showed "until their own request was answered", from a test that stopped 200 ms after the last answer. A longer run showed the other **User**'s data staying, with no new request to replace it. A claim that nothing does something ("no page …", "no caller …") comes from a search of every place that could, named with the claim: in `design/12` "no page disables a button for another reason as its loading ends" was written without one, and the login and register forms both do. Read the result, then write the claim in a later command: in `app-shell/04` one command ran a test, wrote the claim into the ticket and committed it, and the test had failed.

An open question that rests on what the app does today is run before it goes to the **User**, and the ticket says what the run showed; "not run yet" isn't enough. In `auth/12` one was asked with that label, and running it after the answer exposed a bug in the pull request then waiting for the **User**'s review.

An option offered to the **User** is tried before they are asked to choose. One that would have to be built first may be called untried instead. In `job-applications/11` they chose shorter labels that "should" fit on one line; the labels were 15px too wide, and fitting them took a padding change the **User** hadn't been asked about. A trial change to the source that a test can judge runs in a temporary copy, with `npm run test:on -- HEAD <test file> --replace <path> <old> <new>`: the working copy is what the **User**'s dev server shows.

A recommendation names every written rule it goes against, beside the recommendation: search the specs, `docs/ui-behaviour.md`, `CODING_STANDARDS.md`, `docs/testing.md` and the ADRs for its subject first. In `auth/12` the **User** agreed to keep data on screen that the auth spec's story 38 forbids, took it back once told, and the ticket was rewritten.

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/` (creating the directory if needed).

## Failure outcomes

Every request the app sends, whether a **User** action or the app itself (a refresh, a refetch) triggers it, has a failure outcome: what the **User** sees and what state the app keeps when the request gets no answer, and for each status that matters. "The endpoint always answers 204" leaves the case where no answer arrives at all.

- **Writing a ticket**: a criterion that turns an input into an outcome (parsing a header, a length limit) lists its edge values: zero, empty, and the limit itself. The statuses a request can get are the `responses` of its operation in `src/shared/api/schema.d.ts` (`operations.replace`). Its limits (`maxLength`, `minimum`) are only in the OpenAPI document (`OPENAPI_URL` in the README), because the generated types drop them. When the document doesn't say what a limit counts (characters, UTF-16 units, code points), send the running API one value at the limit and one past it, and write the answer into the spec. A ticket with a request whose failure outcome is still open is `needs-triage`, and its open question says so.
- **The table**: a ticket written after `auth/13` that sends or changes a request holds this one, with a row per request and every cell filled. "As today" and "the same as while a form saves" are answers once run or found in a spec, and so is "can't happen, because …"; a cell nobody has decided says "open question". "The data stays on screen" answers only for data already there: say what a first load, or a new filter, sort or page, shows too, as `job-applications/24` left out. Prose hides the gaps: `auth/13` went to its review without expiry, a logout, another login and the toasts, though its author had just read this section.

  | Request | No answer | Each status that matters | **User** leaves, presses again, or uses another control | "Log out" | Session expires | Logout in another tab | Same **User** logs in in another tab | Another **User** logs in in another tab | Toasts already on screen: which go, and when |
  | ------- | --------- | ------------------------ | ------------------------------------------------------- | --------- | --------------- | --------------------- | ------------------------------------ | --------------------------------------- | -------------------------------------------- |

  The six columns from "**User** leaves" to "Another **User** logs in" are about the time while the request is unanswered. In `notes/06`, back during a slow logout asked a second time, and "Keep editing" there still lost the **Note**. In `job-applications/14` a session that expired while the app was asking who had logged in dismissed its own "Your session expired. Log in again."; two review rounds and CI passed it.
- **Implementing a ticket**: when a request's failure outcome, or what happens while it is unanswered, is missing from the ticket and the spec, or an edge value falls between the ticket's rules (`Retry-After: 0` is a whole number of seconds that leaves nothing to wait for), ask the **User** before choosing one, and record the answer in the ticket and the spec.

## New controls

A ticket that adds something to press says, for each control: its label, its icon and tone, what it does while its request runs, and what moves when it is pressed. A choice the design spec already settles is named by its building block; any other is asked of the **User**, with a screenshot of a rough version when words don't settle it. In `notes/04` the label, icon, colours and motion were each decided during the pull request's review, which added seven commits.

## Required tests

Every test a ticket requires names the page or action that produces it, so the test can drive the app to it.

- **Writing a ticket**: when no page can produce a required test yet, the ticket says how the test produces it instead, or which later ticket owns it. Each new behaviour gets a required test that fails on today's code; when the ticket claims how the code behaves today ("Zod counts UTF-16 units"), run it to check.
- **A ticket for something that opens from a part that stays mounted between pages**, such as the header, says what a page change does to it: back, forward and a redirect. `app-shell/04` left this out, and its menu would have stayed open over the next page.
- **A criterion that sends the User to a page** ("lands on home") also says what happens when they are already on it, and gets a required test for that case: the page stays mounted, with its open modals, half-filled forms and data.
- **A ticket about what fits on a screen** measures every state of each page it covers (loading, empty, no matches, a failed load, every filter set), and says which it leaves out. `design/15` measured only the full list; the empty one and a date range's filter pill scrolled sideways too, and came out during its review.
- **Implementing a ticket**: check each required test has its producer before writing code; when one has none, ask the **User** how to produce it, and record the answer in the ticket. When a required test passes before the change, record why in the ticket.

## Decisions that change a written rule

A ticket's decision can go against a rule already written down: in `CODING_STANDARDS.md`, `docs/testing.md`, `docs/ui-behaviour.md`, the design spec, an ADR or the glossary.

- **Writing a ticket**: name the rule next to the decision, and add an acceptance criterion that updates it.
- **Implementing a ticket**: when the change goes against a written rule the ticket doesn't name, ask the **User** which one gives way before coding that part, and record the answer in the ticket. Ask even when the ticket's wording is clear: a ticket that doesn't name the rule didn't decide against it. In `notes/04` the agent built the ticket's wording, wrote the exception into two docs and then asked; the **User** chose the rule. The ticket's own acceptance criteria count: meeting one other than as worded (a check in `beforeLoad` where it says "in the route's params") is a question for the **User** before coding.
- **Recording a decision**: each decision in a ticket's `## Comments` quotes the **User**'s answer, or is written as an open question for them; an open question is for a choice no written rule covers. A choice the ticket and spec leave to the implementer is recorded as one ("the spec leaves the URL form open; chose …"); a note that explains a departure from the wording is still a question, as `job-applications/03`'s two sort params were.
- **Adding an app-wide rule** (to `docs/ui-behaviour.md`, `CODING_STANDARDS.md`, `docs/testing.md` or the design spec): search the code and the specs it applies to for behaviour that already differs, and add a ticket for each difference, as the "Can't reach the server" rule added `auth/11`.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `.scratch/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `.scratch/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `.scratch/<effort>/issues/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`.
