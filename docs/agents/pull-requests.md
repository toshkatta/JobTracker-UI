# Pull requests

How a branch becomes a pull request and lands on `main`. `issue-tracker.md` has the rest: the ticket's status to set before the pull request opens, the review a new or rewritten ticket gets, and running a claim before stating it ("Claims and questions").

## Opening the pull request

A branch starts from an up-to-date `main` and takes as many commits as the work needs; the **User** reviews the pull request commit by commit.

Commits made after the last code review, its own fixes included, are reviewed before `gh pr create`: run step 1 of "Merging the pull request" now, so its findings reach the **User** with the pull request instead of holding up the merge after their review, as in `notes/09`. A commit that only applies a review's findings, and changes nothing but comments, test titles, the names of local variables and helpers, and test lines copied exactly from the review, counts as reviewed, here and at merge. So does one that only changes displayed text, wherever it is quoted, to wording the **User** gave or agreed to. The pull request names each such commit. Commits added later, during the **User**'s review, are reviewed the same way before the **User** hears they are ready; until then, a message about them says the review is still running. In `job-applications/09` the search's delay was called ready unreviewed, and its two bugs came out only once the **User** had finished reviewing.

The branch's first review always uses the skill. After it, one agent covering both standards and spec replaces the skill's two when the code to review adds at most 100 lines, however many it removes, or changes only tests; the files step 1 leaves out don't count. This holds here, during the **User**'s review and at merge. In `app-shell/04` the skill's two agents went over a 65-line fix and found only comment wording.

When a review's findings are side effects of an earlier fix, look for a simpler fix before patching them or asking the **User** about them. In `job-applications/10` one workaround, Apply waiting for the modal to close, led to four such findings and three questions, and was then removed whole.

Every finding of every review is either fixed or listed for the **User** with the reason it wasn't, in the message that says the work is ready. In `design/09` a finding that a test couldn't fail was dropped, and the **User** was told none were left.

When the work changes the app, the message that says it is ready names two or three things for the **User** to try on their dev server, what changed in timing or motion first: no test or reviewer feels a pause. In `job-applications/10` the **User** found one within minutes of trying the page, after every review had passed.

Each claim under Evidence names the commit it ran on and states only what was run: "the full suite passed once on `12e3464`", not "passes". Before `gh pr create`, check every claim in the whole text against the session, "Merge Danger" included: one that wasn't run is run now or taken out, unless `docs/agents/issue-tracker.md` ("Claims and questions") allows it as read from the code. In `notes/11` a gap "only read from the code" went into the pull request; run later, it was wider than described.

A run is evidence only for the tree it started on: leave the files alone until it ends. A red run before the code is one test file, so it finishes in the foreground; a failing browser test waits out its timeout (about 15 seconds each), so give an expected red run `--testTimeout=7000`.

To show a test fails without the change, run it on the commit the branch started from: `npm run test:on -- main <test files> <new test helpers>` leaves the working copy, and the **User**'s dev server, as they are. To take out one line instead, commit, make a diff that removes it from the source, never from the test, and run `npm run test:on -- HEAD <test file> --patch <diff>`, which leaves them alone too. Compare how many new tests failed with how many were written, and name in the pull request each one never seen red: in `job-applications/12` a `-t salary` filter skipped three of eight, and the pull request didn't say so. A run is red only when the named test fails at the assertion for the behaviour taken out: one that fails in a setup or cleanup step, reports the test skipped, or finds no test, shows nothing. `test:on` ends with the line each failed test stopped at: count from that list, never from the number of failures. For an assertion the old code stops short of, take out the source line behind it the same way and run that one test, or name the assertion in the pull request as never seen red. In `auth/12` the pull request said 42 tests failed on `main`, and the **User** approved it before the agent saw that several had stopped waiting for a request `main` never sends. "Passes on the old code" needs a run there that ended without any error: in `app-shell/05` the **User** was told so after a run that had failed in its cleanup.

A test that replaces a removed one goes red on every source line the removed one did: take out one line at a time, and run both. In `notes/10`, removing one line and changing another in the same run hid that nothing tested the removed one any more.

For a new component, take out the line each assertion covers, not the file: without the file every test fails at its first step, which proves nothing about the assertions after it. An assertion that still passes started from the state it checks. In `notes/02`, "the box has focus after saving" passed on a save by keyboard, where focus never left the box, while the button's save lost it.

## Merging the pull request

The agent merges a pull request only when the **User** says they are done reviewing that one. Every pull request, a `retro/…` or `plan/…` one included, lands on `main` as a merge commit with a single commit beside it:

1. Review the code no reviewer has seen: when `git diff --stat <last-reviewed> HEAD -- . ':!docs' ':!.scratch' ':!*.md'` isn't empty, where `<last-reviewed>` is the commit the last code review ran on, run `mattpocock-skills:code-review` with that commit as the fixed point, or one agent when "Opening the pull request" allows it. Its findings go to the **User**, and the merge waits for their answer. In `notes/04` the review ran on the first commit only, and 41 files changed after it were merged unreviewed.
2. Rebase onto the latest `main` if it has moved, then squash the branch into one commit named after the ticket, or after the pull request when there is no ticket.
3. Compare the squashed commit's tree with the head the **User** reviewed (`git diff <reviewed-head> HEAD`). An empty diff means only history changed. Anything else (a rebase that changed code, a commit added after the review) goes back to the **User** before merging.
4. Push with `--force-with-lease` and wait for every check on the squashed commit to pass with `npm run wait:checks`, in the background, telling the **User** what is being waited for. Read its last line, as piping it hides its exit code. "Not finished" means run it again; a red check goes back to the **User**. `gh pr merge` doesn't wait for the checks.
5. `gh pr merge <N> --merge --delete-branch`, which deletes the local branch too, then pull `main` and run `git fetch --prune`.
