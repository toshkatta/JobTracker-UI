# The select and the tooltip are built on Base UI

A native `<select>` can only be styled while closed: the open list is drawn by the browser, so it can't match the design. The select and the tooltip are therefore built on Base UI (`@base-ui/react`), an unstyled headless library, and wrapped by our own `Select` and `Tooltip` in `shared/ui`, so features never import it. It handles the keyboard, typeahead, positioning and ARIA, and leaves the look and the CSS animations to us. Its popups render into a container that an open modal provides, because anything outside a modal `<dialog>` sits behind its top layer and is inert.

The multi-select's popover is built on Base UI too (its `Popover`, behind our `MultiSelect`), for the same reasons: positioning, focus moving in and back out, and closing on Escape or a click outside.

Base UI's docs ship with the package, at `node_modules/@base-ui/react/docs/react/components/<name>.md`, so they match the installed version. Their tables are wide: list a page's `###` headings first, then read the section you need.

## Considered Options

- **Styling the native `<select>` with `appearance: base-select`**: almost free, but only Chromium supports it, so Firefox and Safari would still show the browser's list, and it does nothing for tooltips.
- **A hand-built listbox and tooltip** on the popover API and CSS anchor positioning: no dependency, but we would own the accessibility edge cases (typeahead, active descendant, scroll into view, screen-reader quirks) for two components.
- **Radix or React Aria**: comparable, but Base UI covers both components with one unstyled package and styles cleanly with CSS Modules and data attributes.
