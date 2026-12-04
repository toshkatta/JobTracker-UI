# 07: Tooltips on icon-only buttons

**What to build:** Every enabled icon-only `Button` shows a small inverted tooltip with its label ("Close", "Delete", "Switch to dark theme") on hover and keyboard focus, animated in and out. The password toggle switches to a swapping label so its tooltip is never wrong. See the parent spec, `.scratch/design/spec.md` (Icons, Tooltip, Motion, Colour) and ADR 0004.

**Blocked by:** 06 (A select whose list matches the design), for the Base UI dependency and the popup container

**Status:** ready-for-agent

- [ ] A `Tooltip` in `shared/ui` on Base UI's tooltip, portalled into the shared popup container; one provider at the app root sets the delay (about 500 ms) so that, while one tooltip is showing, the next appears at once
- [ ] `Button` wraps itself in a `Tooltip` whenever it is icon-only and not disabled or loading; the text is its `label`; there is no separate tooltip prop or opt-out
- [ ] Shows on hover and on keyboard focus, not on click focus or touch; hides when the pointer leaves, on blur, on press and on Escape, and Escape closes only the tooltip, not a modal under it
- [ ] Visual only: the tooltip is `aria-hidden`, and the button's accessible name stays its `aria-label`, so screen readers don't hear it twice
- [ ] The look: `--color-tooltip-bg` / `--color-tooltip-text` tokens in both themes, 12/16 text, 8px radius, no arrow and no border, below the button and flipping above when there's no room
- [ ] Animation in plain CSS: fades in while sliding 4px away from the button, reversed on close, `--duration-fast` with the shared ease-out; only a fade with `prefers-reduced-motion`
- [ ] Password field: the toggle is labelled "Show password" or "Hide password" for what pressing it does, and drops `aria-pressed`
- [ ] The style guide's icon-only buttons show their tooltips in both themes; the disabled one shows none
- [ ] Route-level browser tests cover: hovering and keyboard-focusing an icon-only button shows its label as a tooltip; Escape and leaving hide it; a disabled icon-only button shows none; the password toggle's name switches between "Show password" and "Hide password" as it reveals and hides the text (replacing the `aria-pressed` check)
