# 13: Coloured icon buttons are softer until hovered

**What to build:** The flag, the pencil and the bin on a **Note** keep their green, blue and red, in a softer shade, and get their full colour with a matching tint under the pointer.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

The icons always have their full colour, and hovering adds the grey every ghost button gets. Repeated on every **Note**, they compete with the "Important" badge.

## Decisions

- **At rest**: the tone's colour, softened, but at least 3:1 against the card in both themes. In the mockup, at 60% strength, the green and the blue came out at about 2.9:1 in the light theme; by calculation 65% gives all three at least 3:1.
- **Hover and keyboard focus**: the full colour. Hover also gets the tone's own badge background instead of the grey.
- **Where there is no hover** (`hover: none`, touch): the full colour always.
- It holds for every icon-only button with a tone. A button with a label, such as Edit and Delete in the details panel, stays as it is, and so does an icon without a tone, such as the crossed-out flag.

## Written rules this changes

- `.scratch/design/spec.md`, "Button" ("its colour goes on the icon, never the background") and "Focus and states", "Hover" (ghost buttons get the alt surface).

## Acceptance criteria

- [x] As decided, in both themes, with the change of colour over `--duration-fast`
- [x] While the flag is being saved, its spinner keeps the text colour, as today
- [x] New colours or strengths are tokens
- [x] The style guide shows them at rest and hovered; the design spec says so
- [x] The look is checked by eye with `npm run screenshot`, with and without `--hover`: the design spec has no tests of colours

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. They like the colours and chose the softer version from a mockup, with the stronger blue and the full colour on touch (2026-12-30).

Rules compared before coding (2026-12-30), no conflicts beyond the ones "Written rules this changes" names: the design spec, "Colour", "Focus and states", "Motion", "Button" and "Testing Decisions"; `docs/ui-behaviour.md`, "Loading"; `CODING_STANDARDS.md`, "Styling and accessibility", "Tests" and "Comments". Left out: the ADRs, the glossary and the other features' specs, as nothing about data, sessions, requests or wording changes.

Implemented without the **User** at hand (2026-12-30). Choices Claude made:

- The softer shade is the icon at 65% opacity, one token (`--opacity-icon-rest`) for all three tones in both themes. By calculation the lowest is 3.18:1 on a card, the green in the light theme.
- A disabled icon-only button with a tone keeps the softer shade under its usual 50%, also under the pointer (on touch, the full colour under it). Only the style guide has one.
- The style guide shows the hovered look live, under the pointer, as it already does for every button, instead of a copy drawn as if hovered.
