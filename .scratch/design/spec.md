# Design

Status: ready-for-agent

## Problem Statement

The plan so far builds every screen with plain, semantic markup and leaves the look for "the design work" to restyle later. There is no visual identity yet: no colours, type, spacing or shapes, no dark theme, and no shared visual building blocks. If features are built first and restyled afterwards, every screen is touched twice, and each feature ends up making its own small visual decisions that later have to be undone.

## Solution

One visual system, built right after project setup and before any feature, so that every feature is styled from the start. It covers:

- **Themes**: a light and a dark theme, switched by a button. The first visit follows the operating system; after that the **User**'s choice is remembered.
- **Look**: a pine green accent, untinted zinc greys, Inter for text and Lucide for icons.
- **Tokens**: a small set of values for colour, type, spacing, corner radius, shadows and motion. Every stylesheet uses these tokens, never raw values.
- **Shared building blocks**: buttons, form fields, badges, cards, a spinner and skeletons, so features only assemble them.

The look is calm and uncluttered: thin borders, no shadows except on things that float above the page, soft tinted badges with icons, and one accent colour. Edit and delete icons are blue and red.

## User Stories

1. As a **User**, I want a light and a dark theme, so that the app is comfortable in a bright office and late at night.
2. As a **User**, I want the app to start in my operating system's theme, so that it matches the rest of my computer without me doing anything.
3. As a **User**, I want a button that switches between light and dark, on every page including login and register, so that I can choose for myself.
4. As a **User**, I want my theme choice remembered in this browser, so that I don't pick it again on every visit.
5. As a **User**, I want a reload in dark mode never to flash white, so that the app doesn't glare at me.
6. As a **User**, I want one accent colour (pine green) for actions, links, focus and selection, so that I always know what I can act on.
7. As a **User**, I want each **Status** to have its own soft colour and icon, so that I can tell them apart at a glance, even if I can't distinguish colours well.
8. As a **User**, I want text that is easy to read in both themes, so that I never strain to make something out.
9. As a **User** on a phone, I want inputs with text large enough that the browser doesn't zoom in when I tap them, so that the page stays put while I type.
10. As a **User** using a keyboard, I want a clearly visible focus indicator on every interactive element, in both themes, so that I always know where I am.
11. As a **User** who has asked their system to reduce motion, I want animations replaced by gentle fades or none, so that the app doesn't make me uncomfortable.
12. As a **User**, I want buttons that show a small spinner and keep their size while they work, so that the layout doesn't jump and I know my click registered.
13. As a **User**, I want to show the password I'm typing, so that I can check it before submitting.
14. As a **User**, I want icons beside text to support it, never replace it, so that I'm never left guessing what an icon means. The one that says something of its own, a **Summary card**'s icon after its title, says it in a tooltip (`job-applications/24`).
15. As a **User** of a screen reader, I want decorative icons ignored and icon-only buttons named, so that I hear only what matters.
16. As the developer, I want every colour, size, radius, shadow and duration to come from one token stylesheet, so that the design stays consistent and a change is made in one place.
17. As the developer, I want shared buttons, fields, badges, cards, a spinner and skeletons ready before the first feature, so that features assemble screens instead of styling them.
18. As the developer, I want badges to know only about colour tones, not about **Statuses**, so that shared UI stays free of domain knowledge (ADR 0001).
19. As the developer, I want a style guide page showing every token and building block in both themes, so that I can check the design without building a feature.
20. As a reviewer browsing the portfolio, I want the app to look finished and consistent, so that the front end holds up next to the backend.
21. As a **User**, I want a select's list of options to look like the rest of the app, not like my browser's default menu, so that the app feels finished.
22. As a **User**, I want each **Status** option to show its badge, in the list and in the closed field, so that I recognise it the same way I do on the cards.
23. As a **User**, I want hovering or focusing an icon-only button to show a tooltip saying what it does ("Close", "Delete"), so that I never guess what an icon means.
24. As a **User**, I want select lists and tooltips to animate in and out gently, and only fade when I've asked my system to reduce motion, so that they feel smooth but never distracting.
25. As a **User**, I want to tick several options in a filter and apply them together, so that the list doesn't reload after every tick.
26. As a **User**, I want each applied filter except a search, which its own box shows, shown as a pill I can remove on its own, grouped by filter, so that I can see and undo exactly what narrows the list.
27. As a **User**, I want adding, removing and clearing filters to move the content smoothly rather than jump, so that I don't lose my place.
28. As a **User**, I want to pick a range of dates and times in whole hours, or a preset such as "Last 7 days", and never be able to end it before it starts, so that a range filter is quick to set and always valid.
29. As a **User**, I want the filters that don't fit the toolbar behind one button that shows how many are set, in a modal that works the same on a phone, so that I always know something narrows the list.

## Implementation Decisions

### Approach

- **Plain CSS and CSS Modules, as project setup decided.** No Tailwind. The token values follow Tailwind's proven scales (spacing steps, type scale, colour shades), copied into our own custom properties.
- **The token stylesheet** from project setup is where every value lives. Components read tokens only. Stylelint's existing setup stays; a rule that bans raw colour values outside the token file is welcome if it's cheap to add.
- **Font**: Inter, self-hosted through `@fontsource-variable/inter`, so no third-party request is made. Salaries, dates and counts use `font-variant-numeric: tabular-nums`.
- **Icons**: `lucide-react`, re-exported through one shared icons module that everything imports from (`CODING_STANDARDS.md`, "Libraries"). Default stroke width 2. Icons are 16px beside 14px text and inside buttons and inputs, and 20px in icon-only header buttons. An icon next to a text label is decorative (`aria-hidden`), except a summary card's after its title, which is named by its tooltip's text. An icon-only button always has a label that names what pressing it does ("Close", "Delete", "Sort ascending"); it is both the accessible name and the tooltip text. An icon-only toggle swaps its label ("Show password" / "Hide password") rather than using `aria-pressed`, so its tooltip is never wrong; a toggle with visible text, such as a range's preset, keeps its label and uses `aria-pressed` (`design/09`).
- **Base UI** (`@base-ui/react`, unstyled) is the one component library: the select, the multi-select's popover and the tooltip are built on it and styled with CSS Modules and tokens, behind our own `Select`, `MultiSelect` and `Tooltip` in `shared/ui` (ADR 0004). Other building blocks stay plain HTML.

### Themes

- The theme is set as `data-theme="light"` or `data-theme="dark"` on `<html>`, and every colour token has a value for each theme. The same element also sets the CSS `color-scheme` property, so scrollbars and native controls match the theme.
- **First visit**: follow `prefers-color-scheme`. **After the first click** on the toggle: the choice is stored in `localStorage` and wins from then on.
- **No flash**: a small inline script in `index.html` reads the stored choice (or the OS setting) and sets `data-theme` before the first paint.
- **Toggle**: an icon-only button showing a moon in the light theme and a sun in the dark one, named for what it does ("Switch to dark theme" / "Switch to light theme"). It sits in the protected header (next to logout) and in the top-right corner of the login and register pages. It lives in shared UI, and auth's layouts place it. In the menu drawer it is a full-width row instead, with the icon and a visible label for the theme it switches to ("Dark theme" / "Light theme", `app-shell/04`).
- Two states only (light and dark). "Follow the OS" applies only until the **User** first chooses.

### Colour

All text pairs below meet WCAG AA (4.5:1 for normal text) in both themes, including the badge text on its own background over a surface.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--color-bg` | `#FAFAFA` | `#09090B` | page background |
| `--color-surface` | `#FFFFFF` | `#18181B` | cards, inputs, modals |
| `--color-surface-alt` | `#F4F4F5` | `#1F1F23` | hover fills, skeletons, raised layers in dark |
| `--color-border` | `#E4E4E7` | `#2E2E33` | borders and dividers |
| `--color-text` | `#18181B` | `#EDEDEF` | body text |
| `--color-text-muted` | `#56565E` | `#A1A1AA` | secondary text, labels, placeholders |
| `--color-accent` | `#1F6F50` | `#4CB98A` | primary buttons, focus, selected states |
| `--color-accent-hover` | `#185A41` | `#63C89C` | primary button and picked day or time, hovered |
| `--color-on-accent` | `#FFFFFF` | `#082016` | text and icons on the accent |
| `--color-accent-text` | `#1A6447` | `#6FCC9F` | links and accent-coloured text |
| `--color-accent-soft` | `#E3EFE8` | `#193126` | selected option background, days between a range's ends |
| `--color-accent-soft-highlight` | accent-soft with 12% accent | accent-soft with 12% accent | the same, highlighted |
| `--color-focus-ring` | accent at 20% | accent at 33% | soft ring around a focused input |
| `--color-danger` | `#B93A2E` | `#EE7A6E` | destructive buttons, field errors |
| `--color-danger-hover` | `#9E3127` | `#F28F85` | destructive button hover |
| `--color-on-danger` | `#FFFFFF` | `#2A0B09` | text on the danger colour |
| `--color-tooltip-bg` | `#27272A` | `#EDEDEF` | tooltip background (inverted) |
| `--color-tooltip-text` | `#FAFAFA` | `#18181B` | tooltip text |

**Badge tones** (background / text / border). Light uses solid tints; dark uses translucent tints over the surface.

| Tone | Light | Dark |
|---|---|---|
| blue | `#EAF2FF` / `#1D4ED8` / `#C9DBFB` | `rgb(96 140 255 / 0.14)` / `#A3C0FF` / `rgb(96 140 255 / 0.34)` |
| violet | `#F3EEFF` / `#6D28D9` / `#DDD0FA` | `rgb(160 110 255 / 0.16)` / `#C9AEFF` / `rgb(160 110 255 / 0.36)` |
| orange | `#FFF1E6` / `#A6470C` / `#F6D3B8` | `rgb(250 140 60 / 0.14)` / `#F8B78A` / `rgb(250 140 60 / 0.32)` |
| olive | `#F0F6E2` / `#4A6E0E` / `#D9E8B5` | `rgb(160 200 60 / 0.14)` / `#C2DE84` / `rgb(160 200 60 / 0.32)` |
| red | `#FDECEC` / `#B42318` / `#F5C9C9` | `rgb(240 90 90 / 0.14)` / `#F7A0A0` / `rgb(240 90 90 / 0.34)` |
| neutral | surface-alt / text-muted / border | surface-alt / text-muted / border |
| accent | accent-soft / accent-text / focus-ring | accent-soft / accent-text / focus-ring |

The accent tone marks an important **Note**. Added in `notes/01`.

**Status mapping** (owned by the job-applications domain, which maps each **Status** to a tone, a Lucide icon and its glossary name):

| **Status** | Tone | Icon |
|---|---|---|
| **Applied** | blue | `Clock` |
| **Interview** | violet | `MessageCircle` |
| **Offer** | orange | `Gift` |
| **Accepted** | olive | `CircleCheck` |
| **Rejected** | red | `CircleX` |
| **Withdrawn** | neutral | `Undo2` |

Olive, not green, for **Accepted**: next to the pine accent, a regular green would read like a button.

**Toast tones**: success uses olive with `CircleCheck`, info uses blue with `Info`, and error uses red with `CircleX`. A toast has the tone's tinted background and border, a tone-coloured icon, body-coloured text (no title), on one line where the wording allows and wrapping onto more lines rather than cutting off when it doesn't, and the floating shadow. Sonner is styled through the shared `notify` module and the toaster's options; features still never import Sonner.

### Type

- **Base size 16px** for body text and every input, so iOS Safari doesn't zoom on focus. 14px for secondary text: card labels, dates, hints, badges.
- **Scale** (size / line height): 12/16, 14/20, 16/24, 18/28, 20/28, 24/32, 30/36. Weights 400 (body), 500 (labels, buttons, badges), 600 (headings, card titles).

### Spacing, shape and depth

- **Spacing** in 4px steps: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- **Radius**: 8px for buttons and inputs, 12px for cards, 16px for modals, fully rounded for badges.
- **Borders, not shadows**: cards and inputs have a 1px border and no shadow. A hovered link card's border turns pine.
- **Shadows only on floating layers**: modals, toasts, the date-picker popup and the select's list, with one shadow token for popups and toasts and a larger one for modals. In the dark theme, floating layers also use the alt surface and a border, because shadows barely show on dark backgrounds.
- **Scrollbars**, app-wide (the page, the select list, textareas, modals, the date picker): thin, a rounded thumb in the border colour that turns muted on hover (where `scrollbar-color` applies, while the scrolling element is hovered, since it can't style a hovered thumb), on a transparent track, in both themes. Set once in the global stylesheet with `scrollbar-width` and `scrollbar-color`, plus `::-webkit-scrollbar` rules for browsers without them.
- **Modal backdrop**: light `rgb(9 9 11 / 0.4)`, dark `rgb(0 0 0 / 0.6)`, with a 4px blur, animated as the modal rules in `docs/ui-behaviour.md` say.

### Focus and states

- **Focus**: buttons, links and link cards get a 2px pine outline with a 2px offset on `:focus-visible`. Inputs get a pine border plus the soft focus ring, on `:focus-visible`, so clicking a select's trigger, which moves focus into its list, shows no ring.
- **Hover**: primary and danger buttons use their hover colours. Secondary and ghost buttons and the options of a select get the alt surface, except an icon-only button with a tone: its icon goes from the softened to the full colour, on the tone's badge background, over `--duration-fast`. Keyboard focus brings the full colour too, without the background, and where there is no hover, as on touch, the icon always has it (`design/13`). The highlighted option (hover or arrow keys) gets the alt surface (in the dark theme, where the list itself is the alt surface, the border colour: `--color-floating-highlight`); the selected option gets `--color-accent-soft` and a check mark, a shade deeper while highlighted (`--color-accent-soft-highlight`). The highlight alone marks an option; it gets no outline (`design/11`).
- **Disabled**: 50% opacity and `cursor: not-allowed`. A loading button keeps its full colour, because its spinner already shows the state.
- **Invalid fields**: a danger border, and the error text under the field in the danger colour with a `CircleAlert` icon.
- **Links**: links inside running text are underlined. Standalone links, such as "Back to the list" with an arrow icon, are underlined on hover, and only the icon and the text take a press, not the rest of their row (`notes/13`).

### Motion

- Tokens: `--duration-fast` 150ms (hover and colour changes), `--duration-popup` 300ms (the select's and multi-select's lists), `--duration-modal` 300ms (modal and backdrop, filter changes), and one shared ease-out curve. Modals use a gentler ease-out of their own (`--ease-modal`), because the shared one finishes its zoom in the first few frames, where it can't be seen (`job-applications/04`).
- **Filter changes**: a navigation that changes a filter starts a view transition (the router's `viewTransition` option), styled in plain CSS: an added pill fades and scales in, a removed one fades and scales out, the other pills and "Clear filters" slide to their places, and the applied-filters line and the content below grow, shrink or wrap smoothly, over `--duration-modal` with the shared ease-out. With reduced motion the pills only fade and the rest changes at once; a browser without view transitions changes at once. Paging and sorting don't animate this way. Neither does the header's app name, which clears the filters by leading home (`app-shell/03`). Nor does any filter change made while a modal or a drawer is on screen, from when it opens until its closing animation has finished: the animation would draw the cards over it, so the list changes at once. The filters modal's Apply is one (`job-applications/10`, `15`). A modal or a drawer that opens while a filter change is animating ends the animation. A search also changes the list at once while the **Status** or the "Sort by" list is open or closing; a change made in the **Status** list itself animates, though its list is closing (`job-applications/15`). The page header and the toasts stay above what moves (`app-shell/03`). Added in `design/08`.
- **Badge that comes and goes, icon that swaps**: a badge a press adds or removes fades and scales in and out like a filter pill; an icon that replaces another in the same button, its spinner included, fades and scales in from half its size. `--duration-popup`, shared ease-out. What is there when the page loads doesn't animate; with reduced motion both only fade. A badge whose change is undone partway turns back from where it had got to. When the badge has a line of its own, what is below it slides along with it; with reduced motion it moves in one step, as the badge comes or once it has faded out (`notes/14`). For the important **Note**'s badge and toggle. Added in `notes/04`.
- **Cards added to or removed from a stack**: an added card unfolds and fades in, a removed one folds away and fades out, and what is below slides along; the empty state swaps with the list the same way. `--duration-popup`, shared ease-out. What is there when the page loads doesn't animate; with reduced motion cards only fade and the rest moves without sliding, as a card comes and once a removed one has faded out. A card that returns while it folds away unfolds from the height it had got to. Added in `notes/04`.
- **Select list**: grows from the trigger's edge (downward, or upward when it opens above) and collapses back into it on close, like an accordion panel, over `--duration-popup` with the shared ease-out. It is laid out at its full size at once and a `clip-path` uncovers it, so the options never reflow. The options themselves don't animate. Keyboard input works from the first frame.
- **Tooltip**: fades in while sliding 4px away from its button; closing reverses it. `--duration-fast`, shared ease-out.
- With `prefers-reduced-motion`, motion becomes a plain fade or nothing, as the rules in `docs/ui-behaviour.md` already say for modals, toasts and the spinner. The select list and the tooltip only fade: no growing, no slide.

### Layout

- **Protected header**: the app mark and name on the left, one link home; the signed-in email, the theme toggle and logout on the right. The email shows alone, on one line, cut off with an ellipsis when it doesn't fit ("Signed in as" is visually hidden text before it). The header is one line tall (`--page-header-height`, worked out from a button's height, so it grows with its buttons on a touch screen, `design/10`) and sticks to the top of the window, over the content scrolling under it (`app-shell/03`). Below 768px an icon-only "Open menu" button stands in for the email, the theme toggle and logout, which move into a drawer (`app-shell/04`). It is built by auth's protected layout from these building blocks.
- **Content** is centred, at most 1200px wide, with 16px side padding on phones and 24px above 640px.
- **Room for a finger**: on a touch screen (`pointer: coarse`, not a narrow window) every button and field that stands on its own is at least 44px tall (`--button-height` and `--field-height`), an icon-only button as wide as it is tall. With a mouse buttons are 38px and fields 42px. A button inside a field, such as "Show password", is as tall as the field allows, up to its border. Checkboxes, the calendar and a toast's close button have one size everywhere (`design/10`).
- **Breakpoints**: 640px and 1024px, and the protected header's own, 768px, from which a typical email fits on its line. The **Job Application** card grid has 1 column below 640px, 2 up to 1024px and 3 above. A page of 12 fills complete rows in all three. Form modals fill the screen below 640px.
- **Auth pages**: a centred card (radius 16px, 1px border, at most 400px wide) on the page background. An error doesn't move the card's top: it stays where the card without any error would be centred, also after the window is resized, and the card grows downward from there, never starting above the window or under the theme toggle (`auth/14`). The line under the heading is balanced over its lines. It holds the app mark, a heading, the form, and the link to the other page. The theme toggle sits in the page's top-right corner.

### Shared building blocks (in `shared/ui`)

Each is a small React component with a CSS Module. Features compose them and add no visual decisions of their own.

- **Button**: as tall as "Room for a finger" ("Layout") says; variants `primary`, `secondary`, `danger`, `ghost`; an optional leading icon, which on a secondary or ghost button can take a badge tone's text colour for what it does: accent marks a **Note** important, blue edits, red deletes, and the label keeps the text colour (added in `notes/04`); icon-only use requires a label, which also shows as its tooltip, and is always a ghost button: at rest its colour goes on the icon alone, softened (`--opacity-icon-rest`, 65%, at least 3:1 against a card in both themes), and it gets its full colour as "Focus and states" says (`design/13`). An `isLoading` prop disables it, shows a small spinner beside the label, keeps its width and sets `aria-busy` (the rule in `docs/ui-behaviour.md`, "Notifications and loading"). The focus it had when loading began comes back when loading ends, unless something else has taken it (the same section, `design/12`).
- **Spinner**: a small and a page size. An optional delay of about 300 ms keeps fast responses from flashing it. With reduced motion it pulses gently instead of spinning.
- **Skeleton**: a block in the alt surface with a soft shimmer, static with reduced motion, for first-load placeholders in the shape of what is loading.
- **Text field**: as tall as "Room for a finger" ("Layout") says, like every one-line field; a label above, an optional leading icon, the input, an optional hint, and an error slot. The error is linked with `aria-describedby` and `aria-invalid`, and can hold a link, which looks like any link inside running text ("Focus and states") and comes after the field in the Tab order (`auth/15`). It works with React Hook Form through a forwarded ref. Every field's label is only as wide as its text and shows a pointer cursor (the default cursor while the field is disabled); a click on it does what a click on the field does: it focuses a text field and opens a select or multi-select. The space beside it isn't clickable (`job-applications/04`, at the **User**'s request).
- **Password field**: a text field with a lock icon and a show/hide button at the end, an icon-only toggle labelled "Show password" or "Hide password" for what pressing it does. A shown password is ordinary text to a keyboard, so the field tells it not to capitalise, correct or check the spelling (`auth/14`).
- **Textarea**: the same frame as the text field, for multi-line content. It is four lines tall at first (`--textarea-min-height`), grows with its text up to 40% of the window's height (`--textarea-max-height`), then scrolls inside, and shrinks again when text is removed. It has no drag handle; a browser without `field-sizing` keeps the four lines, with a handle (`notes/12`). Something can sit across from its label, such as the remaining characters. Ctrl/Cmd+Enter presses the form's submit button, so it does nothing while that button is disabled. A form can turn on a hint that names this shortcut: while the textarea has the focus, "Ctrl+Enter to save" ("⌘+Enter to save" on a Mac) shows in small muted text on a line of its own under the box, above an error. The line's room is always kept, so nothing moves; where there is no hover, as on touch, there is neither the hint nor its room (`notes/12`).
- **Remaining characters**: small muted text across from a field's label, "12 characters left", shown from 200 characters before the limit and announced politely; past the limit it turns to the danger colour and reads "3 characters over the limit". Added in `notes/02`.
- **Form footer**: the last row of a short form on a page, a small option such as a checkbox at the start and the submit button at the end, wrapping on narrow screens. Added in `notes/02`.
- **Select**: a custom select on Base UI, for the **Status** field and "Sort by". The closed trigger looks like the other fields, with a chevron, and shows the chosen option the same way the list does. The list opens below the trigger (above when there's no room), is at least as wide as the trigger, is at most `min(20rem, 50dvh)` tall (a token) and never taller than the space on that side, scrolls beyond that, and uses the floating-layer look (popup shadow, 8px radius; alt surface and border in dark). An option can carry content beside its text, which the **Status** options use for their badge; shared UI stays unaware of **Statuses**. Options keep their order; the list opens with the selected option in view, marked with a check mark and the soft accent. An optional placeholder ("Choose one") shows muted in the trigger only and is never an option. The same popup on every screen size. Keyboard: Enter, Space or ↓ opens it, typing jumps to a match, Enter picks, Escape closes only the list. Nothing is picked once the list has started closing, however it was closed, and an Enter still held down once it has gone doesn't open it again; once the list has gone, typing on the closed field picks a match (`design/14`). It works with React Hook Form through a `Controller`, and shows the same label, hint, error and disabled states as the other fields.
- **Multi-select**: a filter control whose trigger looks like the `Select`'s and reads a placeholder ("All statuses"), the one chosen option's text, or a count ("2 statuses"). It opens a Base UI Popover in the floating-layer look with a `Checkbox` per option (with the option's content beside it) and ghost "Clear", secondary "Cancel" and primary "Apply" buttons. Ticking changes a draft; Apply hands over the ticked values in the options' order and closes; Cancel, Escape and clicking outside discard the draft; Clear unticks all without applying. Below 640px the three have less padding at their sides, so the list fits a 320px window, and with larger text they wrap (`job-applications/19`). While open it's modal, as the select's list is: the page behind can't be hovered or clicked, so a click on its label closes it. Keyboard: Enter, Space or ↓ opens it on the first option; ↓ and ↑ move between the options, stopping at the first and the last; Space ticks; Enter on an option applies what is ticked and closes, and when nothing has been ticked or unticked since the list opened, it ticks that option first, as the select picks the one it is on; Tab reaches the options and the buttons, where Enter presses the button and the arrows do nothing; Escape closes only the list. Nothing applies once the list has started closing, and a held Enter neither applies in the list it opened nor reopens the one it closed. After a press on a plain part of the list, ↓ goes to the first option (`job-applications/22`). For the **Status** filter. Added in `design/08`.
- **Date-time range field**: two shared date-time fields, "From" and "To", under one group label, side by side and stacked on narrow screens, each optional. The time list steps in whole hours; any minute can be typed; no "not later than now" limit. Neither end can be picked past the other (picking the day the other end is on, at a time past it, gives that end's moment). A typed "To" before "From" shows "Must be on or after the start." under "To" as soon as the **User** leaves the field and its calendar, or presses Enter in the field, and keeps a form from applying; equal ends are fine. Text that can't be read as a date (`.scratch/job-applications/spec.md`, "Shared date-time field") stays, and shows "Enter a date, like 2 Dec 2026, 09:30." under its own end at the same moments, until it can be read or is cleared, or a preset is pressed; it keeps a form from applying too, and a refused form focuses the first end with an error (`job-applications/25`). The calendar shows the days between the ends as a soft accent band. An optional button row of preset toggle buttons from the feature sits above, secondary buttons that turn to the soft accent with an accent border and text while pressed, without changing width; a preset clears the dates, a date turns the preset off, and pressing the pressed one turns it off. Added in `design/09`.
- **Range fieldset**: the two ends of a range under one group label, in a semibold a step above the fields' own labels, side by side and stacked on narrow screens, with an optional row of presets above them, as the date-time range has, and an optional hint below that describes the group. For the date-time range field, and for the salary filter's two text fields, "Minimum" and "Maximum", each with the salary field's `Euro` icon. Added in `job-applications/12`.
- **More filters button**: a secondary button with the `SlidersHorizontal` icon, "More filters", and "· N" when N of its filters are set (named "More filters, N set"). It ends the toolbar's filters, before "Sort by", and is as tall as the fields. It is always as wide as with a count, so "Sort by" doesn't move when a filter is set (`job-applications/19`). Added in `design/09`.
- **Button row**: buttons side by side, or one per row, all at full width, as soon as they don't fit on one line, at any window width; in the same order either way. For a modal's buttons and a range's presets, which try shorter labels first in the filters modal (`job-applications/20`). Added in `job-applications/11`.
- **Filters modal**: a form modal titled "Filters" with stacked fields, a thin line in the space between two filters (`job-applications/11`), and ghost "Clear", secondary "Cancel" and primary "Apply" in the form modal's row of buttons; below 640px the three have less padding at their sides, so they stay on one line at 320px. When either range's preset labels don't fit on one line, both ranges show short ones ("7 days" for "Last 7 days", "> 1 week" for "Over a week ago"), equally wide on one line; a preset's full label stays its accessible name, and a pill always shows it (`job-applications/20`); Clear, apart from the other two at the start, empties the draft; Cancel and Escape discard it without asking, Apply validates, then closes the modal and changes the page at once, without the filter change's animation (`job-applications/10`). Fills the screen on phones. Added in `design/09`.
- **Tooltip**: a small inverted chip (tooltip tokens, 12/16 text, 8px radius, no arrow, no border) above its trigger, flipping below when there's no room. Every enabled icon-only `Button` gets one automatically, with its label as the text; disabled and loading buttons get none. It appears on hover almost at once (after about 100 ms), at once while another tooltip is still showing, and on keyboard focus (not on click focus or touch). It hides when the pointer leaves, on blur, on press and on Escape. It is visual only (`aria-hidden`), because the button's label already names it. A summary card's icon after its title gets one on hover only: the card is one link, so the icon takes no keyboard focus (`job-applications/24`). Text cut off with an ellipsis, such as the header's email, gets one too, showing the text in full, on hover only, because plain text can't take keyboard focus; text that fits gets none (`app-shell/03`). A tooltip too long for the window wraps.
- **Ellipsis text**: one line of text, cut off with an ellipsis when it doesn't fit, and then in full in a tooltip on hover. Added in `app-shell/03`.
- **Visually hidden**: text for screen readers alone, where the look already says it, such as the header's "Signed in as". Added in `app-shell/03`.
- **Checkbox**: a styled native checkbox with its label, for the important flag. Only the box and its text are clickable, never the space beside them, except in the multi-select, where the whole row is.
- **Badge**: a pill with a tone (`blue`, `violet`, `orange`, `olive`, `red`, `neutral`, `accent`), an optional icon, a label and an optional action at its end, such as an applied-filter pill's ✕.
- **Tone icon**: a badge's icon on its own, in its tone's text colour, beside text that already names it, such as each **Status** option in the multi-select, or named itself where no text does. Added in `job-applications/08`.
- **Card**: the bordered surface. A link variant makes the whole card one link, with the pine hover border and the focus outline.
- **Card actions**: a row of buttons along the bottom of a card, right-aligned and set off by a border, such as the details panel's Delete. Added in `job-applications/04`.
- **Modal**: a native modal `<dialog>` at most `--modal-max-width` (30rem) wide, 16px radius, the modal shadow, the floating-layer surface (alt surface and a border in dark), a title with a ghost icon-only "Close" button beside it, an optional muted description, and its content below. It zooms from 90% (`--scale-modal-hidden`) and fades in and out over `--duration-modal` with `--ease-modal`, while the backdrop darkens and blurs; with reduced motion it only fades. Its behaviour follows `docs/ui-behaviour.md`, "Modals". Added in `job-applications/04`.
- **Drawer**: the modal's dialog and backdrop as a panel along the window's right edge, full height and at most `--drawer-max-width` (20rem) wide, leaving at least 48px of the page showing. A heading from the feature with a ghost icon-only close button in the top corner, its content below. It slides in and out over `--duration-modal` with `--ease-modal`; with reduced motion it only fades. Its behaviour follows `docs/ui-behaviour.md`, "Modals". For the header's menu below 768px. Added in `app-shell/04`.
- **Menu row**: a full-width ghost button in a drawer, its 16px icon and label at the start, the spinner taking the icon's place while loading. Added in `app-shell/04`.
- **Labelled text**: a small muted label over text shown in full, wrapping when long, such as the drawer's "Signed in as" over the email. Added in `app-shell/04`.
- **Confirmation**: a modal whose description is the message, with a secondary safe button (focused when it opens) and a danger button for the destructive action, in a right-aligned button row, the destructive one last. Added in `job-applications/04`.
- **Form modal**: a modal holding a form: an error message above the fields for a failure that belongs to no one field, the fields, then a secondary "Cancel" and a primary submit, right-aligned as in the confirmation and set off by a thin line across the modal. When it is too tall for the window only the fields scroll: the title, the error message and the buttons stay in view. When it fits, the buttons are right under the fields, on a phone too. In a window shorter than about 450px the whole modal may scroll instead. The style guide's "Open long form modal" shows one that scrolls (`job-applications/20`). Fills the screen below 640px. Added in `job-applications/05`.
- **Card grid**: a semantic list of cards in 1, 2 or 3 columns at the layout breakpoints, the cards in a row sharing one height; `aria-busy` while it loads. While the next cards load, the cards on screen stay, dimmed (`--opacity-stale`), with `aria-busy`.
- **Toolbar and control group**: a row of controls above the content they shape, wrapping on narrow screens. A control group is a field (`--toolbar-field-width` wide) with icon-only buttons beside it, lined up with its control rather than its label, such as "Sort by" and its direction toggle. The filters come first and what sorts comes last. A button beside a field in a toolbar is as tall as the field (`--field-height`). Below 640px the fields fill their rows: each control group has a row of its own, and "More filters" shares one with the field before it, with less padding at its sides so both fit at 320px (`job-applications/19`). Added in `job-applications/03`.
- **Applied filters**: a line under the toolbar, shown while any filter except a search is in force (the search box shows its own text, `job-applications/09`), grouping its pills by filter with each group's name once ("Status: [Interview ✕] [Offer ✕]"), except a yes/no filter's, whose one pill stands without a group name because its text says it all ("[Has an important note ✕]", `job-applications/13`), groups in the toolbar's order and pills in the order the feature gives (never the order added), and ending with a ghost "Clear filters" button. It stays beside the pills where it fits; on a line of its own its icon is in line with the start of the line above, and its padding at the sides is smaller than a button's usual one (`job-applications/19`). A pill looks like a `Badge` in the tone and icon the feature gives, with an icon-only ✕ named "Remove Interview"; after a ✕, focus moves to the next pill's ✕, the previous one if it was last, or an element the feature names when the line closes. The ✕ looks no larger than its icon, but takes a press on at least 24 × 24px around it. On a touch screen each line of pills is 44px tall, and a ✕ takes a press on its line's full height and up to halfway to the next pill, so it never covers another pill's (`design/10`). "Clear filters" clears the search too. Choosing any other filter adds to this line instead of a button beside the field, so the controls never move. Added in `job-applications/03`; groups, tones and ✕ in `design/08`.
- **Filtered content**: a wrapper around everything under an applied-filters line, with its own `view-transition-name`, so it slides as the line opens, closes or wraps. Added in `design/08`.
- **Page title action**: a page's main action, such as "New job application", sits beside its title and note, and wraps below them on narrow screens. Added in `job-applications/05`.
- **Page title note**: the line under a page's title, such as the count, dims (`--opacity-stale`) while it belongs to the content on screen and the next is loading. It is a skeleton line while the content's skeleton shows, and empty when the load failed, at the same height each time, so what is below it doesn't move. A page that has nothing to say there has no line (`job-applications/21`).
- **Pagination**: a navigation landmark with icon-only first, previous, next and last buttons around a muted "Page X of Y" in tabular digits. First and previous are disabled on the first page, next and last on the last. On a touch screen its larger buttons stand side by side without a gap, so it fits on one line at 320px (`design/10`). Added in `job-applications/03`.
- **Summary card**: a card with a title, an optional tone icon after the title's last word, for something the text doesn't say (it stays with that word, or with its last letter when the word and the icon don't fit on one line together, and never wraps alone, and its tooltip says what it means, `job-applications/24`), something in the top-right corner beside it (a badge), a muted subtitle under both at the card's full width, and labelled values, one per row and all equally tall, label muted on the left and value on the right. A value can take a badge tone's text colour, when the feature gives one, to stand out: orange for how long ago a quiet **Job Application** was last updated, a tone that also marks the **Offer** badge, though an **Offer** never shows as quiet (`job-applications/18`). Long text wraps, the title beside the corner. The labelled values keep to the bottom of the card, so in a row of cards that show the same ones they line up, whatever wraps above them (`job-applications/17`). When a summary heads its page, as in the details panel, the title is 24/32 and the subtitle has the body text's colour, and from 640px to 1023px, where the panel is as wide as the page, its labelled values stand in two columns, filled row by row (`job-applications/27`). A card's skeleton has the same shape.
- **Euro amount**: an already formatted amount with tabular digits after a decorative `Euro` icon, with a visually hidden "€" for screen readers; a missing amount shows muted text instead, never 0.
- **Empty state**: an icon, a sentence and an action, centred in a dashed outline. A muted second sentence under the first can say what the action is good for (`job-applications/21`). A long word in the first, such as a search it quotes, wraps. The action is left out when the place to do it is always on the page right beside the empty state, such as the new-**Note** box under the **Notes** (the **User**'s choice in `notes/01`).
- **Section**: a titled part of a page, its heading (18/28) naming the region. The heading can have an action, a button at the end of its line, such as the **Notes**' "New note"; the line is as tall without one, so nothing moves when it comes or goes (`notes/13`). Code can move focus to the heading, with the usual outline after a key press; Tab passes it by (`notes/09`). On its first load a delayed page-size spinner is centred where its content goes. Added in `notes/01`.
- **Text card and card stack**: a card with a muted caption line, an optional badge after it, icon-only ghost buttons in the top-right corner, and plain text that keeps its line breaks and spaces. The buttons are always at the same place in that corner. Where the card is wide enough, the badge sits right beside them; on a narrow one the caption wraps beside the buttons, and a badge that doesn't fit there goes on a line of its own under the caption, at its start (`notes/14`, shown in the style guide as "Narrow text card"). The stack is a semantic list of cards in one column. For **Notes**. Added in `notes/01`, the buttons in `notes/03`, `notes/04` and `notes/05`. The stack shows an empty state when it has no cards, and animates changes ("Motion").
- **Error message**: a red-toned message with a `CircleAlert` icon, announced when it appears. Forms use it for their form-level error; a load error uses it above a "Try again" button that shows progress while retrying.
- **Theme toggle**: as described under Themes.

Modal, confirmation, toast and date-time field styling follow the rules above, but each is built by the feature spec that first needs its behaviour (modal and date picker in job-applications, toaster in auth), using these tokens:

- **Date-time field**: a leading `Calendar` icon, as a text field's (`design/09`, at the **User**'s request). While empty it shows the example "2 Dec 2026, 09:30" as its placeholder (`job-applications/20`). react-datepicker's popup gets the floating shadow, 12px radius and token colours. The time column fades at its top or bottom edge, with a CSS mask, only while there is more to scroll to on that side (`design/11`); a browser without scroll-driven animations shows no fade. Times use the 24-hour clock. There is no confirm footer: picking fills the field at once, as the job-applications spec says. The week starts on Monday, and the month's name, the arrows and "Time" are centred on one line. The picked day and time are the accent, in its hover shade under the pointer; a typed one that can't be picked is the accent too, with no hover. The days between the ends of a range keep their band there, a shade deeper. A day of another month that can be picked has the muted text colour; only what can't be picked is faded, and it has no hover (`design/11`). The calendar opens below the field, aligned with its start (above when there's no room), with the same gap on either side. On a window too narrow for it under a full-width field, its days get narrower, down to 24px; where it still doesn't fit, as under a "To" beside its "From", it moves towards the window's start, to end where the field does (`design/11`). The time list steps in 15 minutes, or whole hours in a range. Enter in the field with the calendar open closes it and keeps the focus in the field, so a second Enter submits the form, an empty field stays empty, and text that can't be read stays with its error; picking a day leaves the calendar open for a time. Built in `job-applications/05`.

### Style guide page

- A `/style-guide` route, available only in development builds (in a production build it is an unknown URL: `docs/ui-behaviour.md`, "Routing"), shows every colour token, the type scale, the radii and each building block in all its states. It uses the theme toggle, so both themes can be checked on one page. It is the place to review the design, and the seam the browser tests use for the building blocks.

## Testing Decisions

- **What makes a good test**: it renders real UI and asserts what a **User** perceives (roles, names, states, focus) and, for theming, the observable theme on the document. It never asserts on class names, token values or a fixed number of pixels. Where the layout is the behaviour, it compares positions or sizes with each other: a loading button keeps its width, a button row's buttons are on one line or one per row, the header doesn't cover the focused control (`job-applications/11`).
- **Route-level browser tests (the project-setup seam)** on the style guide route:
  - **Theme**: the first visit follows an emulated `prefers-color-scheme` in both directions; clicking the toggle switches `data-theme` and the toggle's accessible name; the choice survives a reload and wins over the OS setting.
  - **Button**: a loading button is disabled, has `aria-busy`, shows a spinner and keeps its width; an icon-only button has an accessible name.
  - **Password field**: the toggle switches the input between hidden and shown, and its name between "Show password" and "Hide password".
  - **Select**: the trigger is named by its label; the list opens scrolled to the selected option, which keeps its place in the order; it opens with the keyboard and the mouse; picking an option updates the trigger and closes the list; Escape closes the list and keeps focus on the trigger; while the list closes, Enter, Space or a letter after Escape keeps the value, and so does a letter after a pick; an Enter held down after either never opens the list again; typing on the closed field picks a match; the placeholder isn't an option; the selected option is marked selected.
  - **Multi-select**: the trigger is named by its label and reads the placeholder, the one option or the count; ticking changes nothing until it is applied; Apply reports the ticked values in order and closes; Cancel, Escape and clicking outside discard the draft; Clear unticks all without applying; closing returns focus to the trigger; ↓ opens it, the arrows move between the options, and Enter on one applies as described.
  - **Applied filters**: each group's name shows once; a pill's ✕ is named for its value, removes it and moves focus to the next ✕, or the previous one when it was last; a press just outside its icon removes it too, and on a touch screen a press between two lines of pills removes the nearer one.
  - **Room for a finger**: a button and a field are taller on a touch screen than with a mouse.
  - **Date-time range field and filters modal**: the ends are named "From" and "To"; whole-hour times; days before "From" greyed out in "To", and days after "To" in "From"; a typed "To" before "From" is refused on Apply, and so is text that is no date in either end; a preset and a date turn each other off; the button's name carries its count; Clear, Cancel and Escape as described.
  - **Calendar**: the week starts on Monday; the whole calendar is inside a window 320px or 350px wide, below and above the field; the month's name and the arrow are on one line; the picked day and time keep a contrast of 4.5:1 at rest, under the pointer and with keyboard focus, in both themes; only what can't be picked is faded; what can't be picked has no hover; a range's band stays under the pointer.
  - **Tooltip**: hovering or keyboard-focusing an icon-only button shows its label as a tooltip, and Escape or leaving hides it; a disabled icon-only button shows none.
  - **Fields**: an invalid field exposes `aria-invalid` and its error through `aria-describedby`.
  - **Textarea**: its height and its shortcut hint are tested on the **Notes** instead (`.scratch/notes/spec.md`).
  - **Spinner**: the delayed spinner is absent before its delay and present after.
- **Unit tests (Node project)**: the theme module's pure decision: stored choice, else OS setting.
- **No visual regression tooling.** The style guide page is checked by eye in both themes before each ticket is finished.
- **Prior art**: the sample route test from project setup.

## Out of Scope

- A third "follow the OS" toggle state, or per-account theme settings stored on the server.
- High-contrast themes, custom accent colours, or more than two themes.
- Visual regression testing.
- Illustrations for empty states. Empty states use an icon, a sentence or two and, usually, an action.
- An icon font. Icons are inline SVG React components.
- Any backend change.

## Further Notes

- Comes after project setup (it needs the CSS setup from ticket 02 and the test seams from ticket 03) and before auth, which is the first feature to use it.
- Reopened after it was done, to replace the native select's list with a custom one and add tooltips (tickets 06 and 07).
- Relevant decisions: ADR 0004 (Base UI for the select and the tooltip). ADR 0001 (shared UI holds only domain-free building blocks; the **Status** to tone and icon mapping lives in the job-applications domain). App-wide behaviour rules stay in `docs/ui-behaviour.md` ("Modals and forms", "Notifications and loading"); this spec adds the look.
