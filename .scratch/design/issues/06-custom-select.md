# 06: A select whose list matches the design

**What to build:** Replace the shared `Select`'s native `<select>` with a custom select on Base UI, so the open list of options is styled with the tokens instead of drawn by the browser, and animates in and out. **Status** options can show their badge, in the list and in the closed trigger. Also add the shared popup container that lets select lists and tooltips render inside an open modal. See the parent spec, `.scratch/design/spec.md` (Select, Motion, Focus and states) and ADR 0004.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] `@base-ui/react` added as a dependency (`npm install`, not `npm ci`, on this disk); features never import it, only `shared/ui` does
- [ ] A shared popup container: a context that defaults to `document.body` and that the shared modal (job-applications ticket 04) will provide with its `<dialog>`; the select's list (and later the tooltip) portals into it
- [ ] `Select` keeps its `Field` frame (label, hint, error, `aria-invalid`, `aria-describedby`, disabled) and its look when closed, with the chevron; it takes a list of options (value, text, optional content shown beside the text) and a controlled value with a change handler, and works with React Hook Form through a `Controller`; it submits its value under its `name`
- [ ] The trigger shows the chosen option the same way the list does (its badge for a **Status**); an optional placeholder shows muted in the trigger only and is never an option
- [ ] The list opens below the trigger, not over it (Base UI's `alignItemWithTrigger` off), flips above when there's no room, is at least as wide as the trigger, scrolls when long, and has the floating-layer look: popup shadow, 8px radius, alt surface and border in the dark theme
- [ ] Options: alt surface when highlighted (hover or arrow keys), `--color-accent-soft` and a check mark when selected
- [ ] Keyboard: Enter, Space or ↓ opens it; typing jumps to a match; Enter picks and closes; Escape closes only the list and keeps focus on the trigger; Enter never submits the form
- [ ] Animation in plain CSS on Base UI's starting and ending style attributes: zoom from 96% and fade, from the trigger's edge (`--transform-origin`), reversed on close, `--duration-fast` with the shared ease-out; only a fade with `prefers-reduced-motion`
- [ ] The style guide's select section shows it empty with a placeholder, filled, with options carrying a badge, with a hint, invalid and disabled, in both themes
- [ ] Route-level browser tests cover: the label names the trigger; it opens by keyboard and by mouse; picking an option updates the trigger and closes the list; Escape closes the list and focus stays on the trigger; the placeholder isn't an option; the selected option is marked selected; the existing `style-guide-fields` select test still passes or is updated to the new roles
