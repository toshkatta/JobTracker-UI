# 01: Tokens, font and both themes on a style guide page

**What to build:** A developer opens `/style-guide` in the dev server and sees the whole visual foundation: every colour token as a swatch, the type scale, the spacing steps, the radii and the shadows, in Inter. The app renders in a light or dark theme that follows the operating system. Every value lives in the token stylesheet from project setup, and base element styles (body text, headings, links, focus outlines) use them. See the parent spec, `.scratch/design/spec.md`.

**Blocked by:** None within design (needs project-setup 02 and 03)

**Status:** ready-for-agent

- [ ] The token stylesheet defines every colour token and badge tone from the spec for `[data-theme="light"]` and `[data-theme="dark"]`, plus the type scale, spacing steps, radii, shadow, backdrop and motion tokens
- [ ] Inter is self-hosted through `@fontsource-variable/inter` and set as the base font; numbers in data use tabular digits
- [ ] Base styles: 16px body text, headings on the type scale, links underlined in running text, a 2px pine `:focus-visible` outline with a 2px offset, `color-scheme` matching the theme
- [ ] An inline script in `index.html` sets `data-theme` before the first paint, from the stored choice or else `prefers-color-scheme`; a pure function in shared code makes that decision, and the script and the app agree on it
- [ ] A `/style-guide` route, development builds only, shows the tokens, type scale, spacing, radii and shadows
- [ ] Unit tests cover the theme decision: a stored choice wins; with none, the OS setting decides
- [ ] Route-level browser tests cover: with an emulated dark colour scheme and no stored choice, the document is dark; with an emulated light one, light
- [ ] Checked by eye in both themes on the style guide page
