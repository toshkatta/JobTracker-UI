# JobTracker-UI

When you read a doc this file points to, give it a call of its own: several in one call go over the output limit. When an output is still cut to a preview, read the rest before acting or recommending.

## UI behaviour

Building or changing a modal, form, field, toast, loading state, or what a route does on an unknown URL or an error: follow `docs/ui-behaviour.md`.

## Styling

The look (tokens, both themes, the shared building blocks in `shared/ui`) is in `.scratch/design/spec.md`. The `/style-guide` page in the dev server shows all of it.

## Tests

Writing, changing or reviewing a test: `docs/testing.md`. Running or debugging one: the "Tests" section of `docs/development.md`, which also says how to see a browser test's `console.log`.

## Before finishing work

Run these and fix whatever they report; CI runs the same scripts:

- `npm run check`: oxlint, stylelint, the Prettier check and type checking. `npm run format` fixes formatting and import order.
- `npm test`: the unit tests, the lint rules' tests and the browser route tests, headless. While working, run only the test file you are changing; run the full suite once per ticket, on the finished code: after the fixes from the branch's first review. CI covers the small commits after that. Ask the **User** before repeating runs to chase a random failure, and start from the code and CI's screenshots instead.

CI doesn't run the end-to-end tests. After changing a label, a message, or the order of what a page shows, or adding a control, search `e2e/` for the words involved: a second "From" on a page breaks a test that looks for the only one (found in `job-applications/18`). Fix those tests, and run each test you change with the backend up: `npx playwright test <file>` (`job-applications/17`).

Check every screen you changed in both the light and the dark theme: with the dev server running, `npm run screenshot -- <path>` captures the page in both into `.screenshots/`. Capture it at the default width and at a narrow phone's, `--width 350 --touch`: controls that wrap unevenly at either are a problem to fix or ask the user about, even with nothing cut off (`job-applications/11`). Its options put the page in a state first (hover, focus, a loading or error answer, a click, a key, a scroll, halfway through a filter change, logged in, reduced motion, a touch screen, a narrow width, larger text), and `--side-by-side` puts both themes in one image. After changing a field's width, padding or icon, capture it with its longest value where it is narrowest too: at `--width 350`, and just before its row stacks, if it sits in one. The script warns when an input cuts off its text and when content is too wide for the page, though not inside a modal. After changing how a company, a position or a **Note** is laid out, capture it with the longest text the API accepts, as one unbroken word too (`--set company=<text>`): the demo data's are short (`job-applications/17`). After changing something that scrolls, capture it with `--scrollbars` too: the other captures and the browser tests hide the scrollbar, and with it the width it takes. After changing what an animation moves, `--trace-motion` shows whether it slides or jumps: `npm run screenshot -- --help`. Delete `.screenshots/` once the check is done.

## Coding standards

How code is written, and what a review checks in a diff: `CODING_STANDARDS.md`.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. Writing, reviewing, picking up or finishing a ticket, or asking the **User** about one: `docs/agents/issue-tracker.md`.

### Pull requests

Opening a pull request, showing a test fails without the change, reviewing commits added later, or merging: `docs/agents/pull-requests.md`.

### Triage labels

The five default roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) plus `done` once a ticket's pull request is merged, recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
