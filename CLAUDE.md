# JobTracker-UI

## UI behaviour

Building or changing a modal, form, toast, loading state, or what a route does on an unknown URL or an error: follow `docs/ui-behaviour.md`.

## Styling

The look (tokens, both themes, the shared building blocks in `shared/ui`) is in `.scratch/design/spec.md`. The `/style-guide` page in the dev server shows all of it.

## Before finishing work

Run these and fix whatever they report; CI runs the same scripts:

- `npm run check`: oxlint, stylelint, the Prettier check and type checking. `npm run format` fixes formatting and import order.
- `npm test`: the unit tests and the browser route tests, headless.

Check every screen you changed in both the light and the dark theme: with the dev server running, `npm run screenshot -- <path>` captures the page in both into `.screenshots/`, replacing the previous run's captures; add `--hover <role>:<name>` or `--focus <role>:<name>` to see a tooltip, popup or focus ring, `--hold <api-path>` to leave that request unanswered and see a loading state, `--fail <api-path>` to answer it with a 503, `--no-answer <api-path>` to refuse its connection, as when the server can't be reached (both wait out the app's retries, so a load error state shows), `--answer <api-path>=<status>[,<header>:<value>]` for any other answer (`=429,Retry-After:42`), `--fill <label>=<value>` (repeatable) to type into a field, `--click <role>:<name>` (repeatable) to press something first, such as a button that shows a toast, `--wait-for-load` to capture the page the last click loads, such as a reload, `--reduced-motion` for that setting, `--width <px>` for a layout below a breakpoint (default 1280), `--login` for a page only a logged-in **User** can see (it logs in as the dev account in the README), and `--demo` instead for a page that needs data, such as the list (it logs in as the demo account `npm run seed:demo` fills). Delete `.screenshots/` once the check is done.

## Coding standards

How code is written, and what a review checks in a diff: `CODING_STANDARDS.md`.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. Writing, picking up, finishing, opening the PR for or merging a ticket: `docs/agents/issue-tracker.md`.

### Triage labels

The five default roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) plus `done` once a ticket's pull request is merged, recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
