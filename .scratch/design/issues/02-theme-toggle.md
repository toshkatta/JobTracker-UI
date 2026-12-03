# 02: Switch between light and dark

**What to build:** A **User** presses the sun/moon button and the whole app switches theme at once. The choice is remembered in this browser, survives a reload without a flash of the other theme, and wins over the operating system's setting from then on. The toggle is a shared building block that auth's header and login and register pages place later; for now it sits on the style guide page. See the parent spec, `.scratch/design/spec.md`.

**Blocked by:** 01 (Tokens, font and both themes on a style guide page), 03 (Buttons, spinner and icons)

**Status:** done

- [x] A theme toggle in shared UI: an icon-only button (moon in light, sun in dark) named "Switch to dark theme" or "Switch to light theme"
- [x] Clicking it sets `data-theme` on `<html>` and stores the choice in `localStorage` under one fixed key
- [x] After a reload, the stored choice applies before the first paint, whatever the OS setting
- [x] The style guide page shows the toggle
- [x] Route-level browser tests cover: clicking switches the theme and the toggle's name; the choice survives a reload; a stored choice wins over an emulated opposite OS setting
