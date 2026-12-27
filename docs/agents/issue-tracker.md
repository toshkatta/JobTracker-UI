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

Before the first line of code, compare every acceptance criterion with the written rules ("Decisions that change a written rule"), and tell the **User** the result. Quote each criterion that conflicts with a rule the ticket doesn't name beside that rule, and wait for their answer before coding that criterion. With none, say "no conflicts". In `app-shell/03` the agent saw that the home link broke the design spec's filter-change rule, built it, and asked afterwards.

## Done, blockers and reopening

A local file has nothing that closes it, so its `Status:` line does the job:

- **Done**: a ticket is done when the pull request that implements it merges to `main`. Set `Status: done` on that branch, `<feature-slug>/<NN>-<slug>`, before opening its pull request. When every ticket in a feature is `done`, set the spec's `Status:` to `done` too; finished specs stay as a record. `npm run check:ticket` checks both, and CI runs it on every pull request.
- **Ticking a criterion**: tick it when the code meets it as worded, in every case you know of. With a known exception it stays unticked, and the exception is an open question under `## Comments`, until the **User** has answered. In `notes/08` the agent ticked one and wrote its exception down as settled.
- **Blocked by**: list tickets in the same feature by number (`03`) and tickets in another feature as `<feature-slug>/NN` (`design/06`), each followed by its title in parentheses. A ticket is unblocked when every ticket it lists is `done`.
- **Reopening**: when the **User** changes their mind about something done, set the ticket's `Status:` back to `needs-triage`, or `ready-for-agent` if the change is already clear, and append what changed and why under `## Comments`. Reopen its spec the same way. A change too big to fit the old ticket becomes a new ticket instead, and the old one stays `done`.

## Opening the pull request

A branch starts from an up-to-date `main` and takes as many commits as the work needs; the **User** reviews the pull request commit by commit.

Commits made after the last code review, its own fixes included, are reviewed before `gh pr create`: run step 1 of "Merging the pull request" now, so its findings reach the **User** with the pull request instead of holding up the merge after their review, as in `notes/09`. A commit that only applies a review's findings, and changes nothing but comments, test titles, the names of local variables and helpers, and test lines copied exactly from the review, counts as reviewed, here and at merge. So does one that only changes displayed text, wherever it is quoted, to wording the **User** gave or agreed to. The pull request names each such commit. Commits added later, during the **User**'s review, are reviewed the same way before the **User** hears they are ready; until then, a message about them says the review is still running. In `job-applications/09` the search's delay was called ready unreviewed, and its two bugs came out only once the **User** had finished reviewing.

The branch's first review always uses the skill. After it, one agent covering both standards and spec replaces the skill's two when the code to review adds at most 100 lines, however many it removes, or changes only tests; the files step 1 leaves out don't count. This holds here, during the **User**'s review and at merge. In `app-shell/04` the skill's two agents went over a 65-line fix and found only comment wording.

When a review's findings are side effects of an earlier fix, look for a simpler fix before patching them or asking the **User** about them. In `job-applications/10` one workaround, Apply waiting for the modal to close, led to four such findings and three questions, and was then removed whole.

Every finding of every review is either fixed or listed for the **User** with the reason it wasn't, in the message that says the work is ready. In `design/09` a finding that a test couldn't fail was dropped, and the **User** was told none were left.

When the work changes the app, the message that says it is ready names two or three things for the **User** to try on their dev server, what changed in timing or motion first: no test or reviewer feels a pause. In `job-applications/10` the **User** found one within minutes of trying the page, after every review had passed.

Step 1 leaves out `.scratch`, so a ticket the branch adds, or whose open questions or acceptance criteria it rewrites, gets a review of its own before `gh pr create`, on a `plan/…` branch too: one read-only agent checks it against its spec, `docs/ui-behaviour.md`, this file and the code. It reports false claims about today's code or the specs, written rules the ticket changes without naming, and failure outcomes or unanswered-request cases it neither decides nor lists as open questions. In `notes/08` this found about ten gaps in a new ticket, which was reviewed only because it shared a branch with code.

Each claim under Evidence names the commit it ran on and states only what was run: "the full suite passed once on `12e3464`", not "passes". Check each claim against the session before `gh pr create`.

A claim about how the app behaves, or what a test shows, anywhere in a pull request, a ticket or a message to the **User**, is run before it is stated: a test, a screenshot, or watching the page. "From reading the code" is only for what neither a test nor the running page can produce; a throwaway test takes under a minute. In `notes/07` a claim labelled that way was wrong. In `job-applications/06` a gap read from the code went into the pull request as fact, and the **User** chose a fix for it; run, the gap wasn't there. Read the result, then write the claim in a later command: in `app-shell/04` one command ran a test, wrote the claim into the ticket and committed it, and the test had failed.

An option offered to the **User** is tried before they are asked to choose, or called untried. In `job-applications/11` they chose shorter labels that "should" fit on one line; the labels were 15px too wide, and fitting them took a padding change the **User** hadn't been asked about.

A run is evidence only for the tree it started on: leave the files alone until it ends. A red run before the code is one test file, so it finishes in the foreground; a failing browser test waits out its timeout (about 15 seconds each), so give an expected red run `--testTimeout=7000`.

To show a test fails without the change, take out only the source files (`git stash push -- <files>`), never the test with them. Compare how many new tests failed with how many were written, and name in the pull request each one never seen red: in `job-applications/12` a `-t salary` filter skipped three of eight, and the pull request didn't say so. A run is red only when the named test fails at the assertion for the behaviour taken out: one that fails in a setup or cleanup step, reports the test skipped, or finds no test, shows nothing. "Passes on the old code" needs a run there that ended without any error: in `app-shell/05` the **User** was told so after a run that had failed in its cleanup.

A test that replaces a removed one goes red on every source line the removed one did: take out one line at a time, and run both. In `notes/10`, removing one line and changing another in the same run hid that nothing tested the removed one any more.

For a new component, take out the line each assertion covers, not the file: without the file every test fails at its first step, which proves nothing about the assertions after it. An assertion that still passes started from the state it checks. In `notes/02`, "the box has focus after saving" passed on a save by keyboard, where focus never left the box, while the button's save lost it.

## Merging the pull request

The agent merges a pull request only when the **User** says they are done reviewing that one. Every pull request, a `retro/…` or `plan/…` one included, lands on `main` as a merge commit with a single commit beside it:

1. Review the code no reviewer has seen: when `git diff --stat <last-reviewed> HEAD -- . ':!docs' ':!.scratch' ':!*.md'` isn't empty, where `<last-reviewed>` is the commit the last code review ran on, run `mattpocock-skills:code-review` with that commit as the fixed point, or one agent when "Opening the pull request" allows it. Its findings go to the **User**, and the merge waits for their answer. In `notes/04` the review ran on the first commit only, and 41 files changed after it were merged unreviewed.
2. Rebase onto the latest `main` if it has moved, then squash the branch into one commit named after the ticket, or after the pull request when there is no ticket.
3. Compare the squashed commit's tree with the head the **User** reviewed (`git diff <reviewed-head> HEAD`). An empty diff means only history changed. Anything else (a rebase that changed code, a commit added after the review) goes back to the **User** before merging.
4. Push with `--force-with-lease` and wait for every check on the squashed commit to pass (`gh pr checks <N> --watch`, in the background, telling the **User** what is being waited for: GitHub can take minutes to find a runner, and "no checks reported" means they haven't started, so run it again). Read each check's result before calling it green: a watch piped into `tail` exits with 0 when a check failed. `gh pr merge` does not wait for them. A red check goes back to the **User**.
5. `gh pr merge <N> --merge --delete-branch`, which deletes the local branch too, then pull `main` and run `git fetch --prune`.

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/` (creating the directory if needed).

## Failure outcomes

Every request the app sends, whether a **User** action or the app itself (a refresh, a refetch) triggers it, has a failure outcome: what the **User** sees and what state the app keeps when the request gets no answer, and for each status that matters. "The endpoint always answers 204" leaves the case where no answer arrives at all.

- **Writing a ticket**: name the failure outcome next to the request. A criterion that turns an input into an outcome (parsing a header, a length limit) lists its edge values: zero, empty, and the limit itself. The statuses a request can get are the `responses` of its operation in `src/shared/api/schema.d.ts` (`operations.replace`). Its limits (`maxLength`, `minimum`) are only in the OpenAPI document (`OPENAPI_URL` in the README), because the generated types drop them. When the document doesn't say what a limit counts (characters, UTF-16 units, code points), send the running API one value at the limit and one past it, and write the answer into the spec. A ticket with a request whose failure outcome is still open is `needs-triage`, and its open question says so.
- **While a request is unanswered**, the ticket says what happens when the **User** leaves the page, presses the same control again, or uses another one that stays enabled. "The same as while a form saves" is an answer. In `notes/06`, back during a slow logout asked a second time, and "Keep editing" there still lost the **Note**.
- **Implementing a ticket**: when a request's failure outcome, or what happens while it is unanswered, is missing from the ticket and the spec, or an edge value falls between the ticket's rules (`Retry-After: 0` is a whole number of seconds that leaves nothing to wait for), ask the **User** before choosing one, and record the answer in the ticket and the spec.

## New controls

A ticket that adds something to press says, for each control: its label, its icon and tone, what it does while its request runs, and what moves when it is pressed. A choice the design spec already settles is named by its building block; any other is asked of the **User**, with a screenshot of a rough version when words don't settle it. In `notes/04` the label, icon, colours and motion were each decided during the pull request's review, which added seven commits.

## Required tests

Every test a ticket requires names the page or action that produces it, so the test can drive the app to it.

- **Writing a ticket**: when no page can produce a required test yet, the ticket says how the test produces it instead, or which later ticket owns it. Each new behaviour gets a required test that fails on today's code; when the ticket claims how the code behaves today ("Zod counts UTF-16 units"), run it to check.
- **A ticket for something that opens from a part that stays mounted between pages**, such as the header, says what a page change does to it: back, forward and a redirect. `app-shell/04` left this out, and its menu would have stayed open over the next page.
- **A criterion that sends the User to a page** ("lands on home") also says what happens when they are already on it, and gets a required test for that case: the page stays mounted, with its open modals, half-filled forms and data.
- **Implementing a ticket**: check each required test has its producer before writing code; when one has none, ask the **User** how to produce it, and record the answer in the ticket. When a required test passes before the change, record why in the ticket.

## Decisions that change a written rule

A ticket's decision can go against a rule already written down: in `CODING_STANDARDS.md`, `docs/ui-behaviour.md`, the design spec, an ADR or the glossary.

- **Writing a ticket**: name the rule next to the decision, and add an acceptance criterion that updates it.
- **Implementing a ticket**: when the change goes against a written rule the ticket doesn't name, ask the **User** which one gives way before coding that part, and record the answer in the ticket. Ask even when the ticket's wording is clear: a ticket that doesn't name the rule didn't decide against it. In `notes/04` the agent built the ticket's wording, wrote the exception into two docs and then asked; the **User** chose the rule. The ticket's own acceptance criteria count: meeting one other than as worded (a check in `beforeLoad` where it says "in the route's params") is a question for the **User** before coding.
- **Recording a decision**: each decision in a ticket's `## Comments` quotes the **User**'s answer, or is written as an open question for them; an open question is for a choice no written rule covers. A choice the ticket and spec leave to the implementer is recorded as one ("the spec leaves the URL form open; chose …"); a note that explains a departure from the wording is still a question, as `job-applications/03`'s two sort params were.
- **Adding an app-wide rule** (to `docs/ui-behaviour.md`, `CODING_STANDARDS.md` or the design spec): search the code and the specs it applies to for behaviour that already differs, and add a ticket for each difference, as the "Can't reach the server" rule added `auth/11`.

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
