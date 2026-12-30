# 12: Toasts in the app's font, and focus that survives a loading button

**What to build:** Toasts use Inter like everything else, and a button pressed with the keyboard has the focus again once it has finished loading.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Seen in the running app (2026-12-30):

- A toast is in the system's font, not Inter.
- A button is disabled while it loads, so it loses the focus: after marking a **Note** important with Space, or a save that failed, the focus is on no element at all. A second Space does nothing.

## Decisions

- When loading ends, the button gets the focus back if it had it when loading began and nothing else has taken it since. It shows no outline after a click, as today, and doesn't open the button's tooltip again.
- A form that moves the focus itself, to a field with an error, still decides.

## Written rules this changes

- None. `.scratch/design/spec.md`, "Button", and `docs/ui-behaviour.md`, "Loading", get the focus rule added.

## Acceptance criteria

- [x] Toasts of every tone use the app's font
- [x] The focus as decided, in the shared button, so no caller does anything for it
- [x] The focus never comes back to a button in a modal that is closing, nor scrolls the page
- [x] A button that is gone, or disabled for another reason once loading ends, gets nothing
- [x] Both documents say so
- [x] Browser tests: Space twice on the important toggle marks and unmarks it; after a failed save the button has the focus; focus moved elsewhere while loading stays there

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.

Rules compared before coding (2026-12-30), no conflicts: `docs/ui-behaviour.md`, "Modals and forms" and "Notifications and loading"; the design spec, "Font", "Toast tones", "Focus and states", "Button" and "Tooltip"; `CODING_STANDARDS.md`, "Structure", "Functional style", "Styling and accessibility", "Tests" and "Comments"; `auth/14`, which leaves every failure but a refused login to this ticket. Left out: the ADRs and the other features' specs, as nothing about data, sessions or requests changes.

Implemented without the **User** at hand (2026-12-30). Choices Claude made:

- "Nothing else has taken it since" counts an element that had the focus and lost it again: when the **User** tabs on while the button loads and then clicks on plain text, the focus stays on no element.
- A rate-limited login or registration keeps its button disabled for the wait. If the button had the focus, it doesn't get it back, even when the wait ends: this follows from "disabled for another reason once loading ends, gets nothing".
