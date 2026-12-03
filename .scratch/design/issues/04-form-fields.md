# 04: Form fields, including a password field you can reveal

**What to build:** The shared fields every form uses, styled with the tokens: text field, password field with a show/hide toggle, textarea, select and checkbox. Labels sit above fields, errors appear under them and are announced, and input text is 16px so phones don't zoom on focus. See the parent spec, `.scratch/design/spec.md`.

**Blocked by:** 03 (Buttons, spinner and icons)

**Status:** ready-for-agent

- [ ] A text field with a label, an optional leading icon, an optional hint and an error slot; the error and hint are linked with `aria-describedby`, and `aria-invalid` is set when there is an error; it forwards its ref for React Hook Form
- [ ] A password field: a lock icon, and an icon-only "Show password" toggle with `aria-pressed` that switches the input between hidden and shown text
- [ ] A textarea in the same frame
- [ ] A styled native select with a chevron
- [ ] A styled native checkbox with its label
- [ ] States from the spec: pine border plus soft ring on focus, danger border and an error with a `CircleAlert` icon when invalid, 50% opacity when disabled
- [ ] The style guide page shows each field empty, filled, focused, with a hint, invalid and disabled
- [ ] Route-level browser tests cover: the password toggle reveals and hides the text and flips `aria-pressed`; an invalid field exposes `aria-invalid` and its error as its description; the label names the field
