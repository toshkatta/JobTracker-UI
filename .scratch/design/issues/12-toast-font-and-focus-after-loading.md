# 12: Toasts in the app's font, and focus that survives a loading button

**What to build:** Toasts use Inter like everything else, and a button pressed with the keyboard has the focus again once it has finished loading.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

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

- [ ] Toasts of every tone use the app's font
- [ ] The focus as decided, in the shared button, so no caller does anything for it
- [ ] The focus never comes back to a button in a modal that is closing, nor scrolls the page
- [ ] A button that is gone, or disabled for another reason once loading ends, gets nothing
- [ ] Both documents say so
- [ ] Browser tests: Space twice on the important toggle marks and unmarks it; after a failed save the button has the focus; focus moved elsewhere while loading stays there

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.
