# 03: Buttons, spinner and icons

**What to build:** The shared `Button` and spinner that every request-sending action uses, styled with the tokens, and Lucide icons ready for every feature. A loading button keeps its width, shows a small spinner beside its label and can't be pressed twice. See the parent spec, `.scratch/design/spec.md`, and `docs/ui-behaviour.md`, "Notifications and loading".

**Blocked by:** 01 (Tokens, font and both themes on a style guide page)

**Status:** done

- [x] `lucide-react` installed and re-exported through one shared icons module, the only place that imports it; decorative icons are `aria-hidden`
- [x] `Button` with `primary`, `secondary`, `danger` and `ghost` variants, an optional leading icon, hover colours from the tokens, 50% opacity when disabled
- [x] Icon-only buttons require an accessible name (enforced by the component's props)
- [x] An `isLoading` prop: disabled, a small spinner beside the label, width kept, `aria-busy`, full colour kept
- [x] A shared spinner in a small and a page size, with an optional delay of about 300 ms; with reduced motion it pulses gently instead of spinning
- [x] The style guide page shows every variant in normal, hover, focus, disabled and loading states, and the spinner
- [x] Route-level browser tests cover: a loading button is disabled, `aria-busy`, shows the spinner and keeps its width; an icon-only button has its name; the delayed spinner is absent before its delay and present after
