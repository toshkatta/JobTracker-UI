# 07: Tooltips on icon-only buttons

**What to build:** Every enabled icon-only `Button` shows a small inverted tooltip with its label ("Close", "Delete", "Switch to dark theme") on hover and keyboard focus, animated in and out. The password toggle switches to a swapping label so its tooltip is never wrong. See the parent spec, `.scratch/design/spec.md` (Icons, Tooltip, Motion, Colour) and ADR 0004.

**Blocked by:** 06 (A select whose list matches the design), for the Base UI dependency and the popup container

**Status:** ready-for-agent

- [x] A `Tooltip` in `shared/ui` on Base UI's tooltip, portalled into the shared popup container; one provider at the app root sets the delay (about 500 ms) so that, while one tooltip is showing, the next appears at once
- [x] `Button` wraps itself in a `Tooltip` whenever it is icon-only and not disabled or loading; the text is its `label`; there is no separate tooltip prop or opt-out
- [x] Shows on hover and on keyboard focus, not on click focus or touch; hides when the pointer leaves, on blur, on press and on Escape, and Escape closes only the tooltip, not a modal under it
- [x] Visual only: the tooltip is `aria-hidden`, and the button's accessible name stays its `aria-label`, so screen readers don't hear it twice
- [x] The look: `--color-tooltip-bg` / `--color-tooltip-text` tokens in both themes, 12/16 text, 8px radius, no arrow and no border, below the button and flipping above when there's no room
- [x] Animation in plain CSS: fades in while sliding 4px away from the button, reversed on close, `--duration-fast` with the shared ease-out; only a fade with `prefers-reduced-motion`
- [x] Password field: the toggle is labelled "Show password" or "Hide password" for what pressing it does, and drops `aria-pressed`
- [x] The style guide's icon-only buttons show their tooltips in both themes; the disabled one shows none
- [x] Route-level browser tests cover: hovering and keyboard-focusing an icon-only button shows its label as a tooltip; Escape and leaving hide it; a disabled icon-only button shows none; the password toggle's name switches between "Show password" and "Hide password" as it reveals and hides the text (replacing the `aria-pressed` check)

Tooling, from the ticket 06 retro:

- [x] `npm run screenshot -- <path>` (`scripts/screenshot.js`): captures a page in the light and the dark theme against the dev server at `http://localhost:5173`, into `.screenshots/` (gitignored), emptying it first; the `CLAUDE.md` line "Check every screen you changed in both the light and the dark theme" points at it and says to delete `.screenshots/` once the check is done
- [x] ADR 0004 says where Base UI's docs ship: `node_modules/@base-ui/react/docs/react/components/<name>.md`, whose tables are wide, so list a page's `###` headings first
- [x] stylelint refuses `:focus` (`selector-pseudo-class-disallowed-list`), with a message to use `:focus-visible`, so a mouse click shows no ring
- [x] A new dependency no longer fails the first browser test run while Vite bundles it: its entry points in `optimizeDeps.include`, or a comment in `vite.config.ts` saying to run again
