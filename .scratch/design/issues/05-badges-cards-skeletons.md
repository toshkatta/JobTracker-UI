# 05: Badges, cards and skeletons

**What to build:** The remaining shared pieces: a badge in six soft tones with an icon, the bordered card (and a link card whose whole surface is one link), and skeleton placeholders for first loads. Badges know only tones, never **Statuses**; the job-applications domain maps each **Status** to its tone and icon. See the parent spec, `.scratch/design/spec.md`.

**Blocked by:** 03 (Buttons, spinner and icons)

**Status:** done

- [x] A badge with the tones `blue`, `violet`, `orange`, `olive`, `red` and `neutral`, an optional icon and a label, fully rounded, 14px text
- [x] A card surface (12px radius, 1px border, no shadow) and a link card: the whole card is one link, its border turns pine on hover, and it shows the focus outline
- [x] A skeleton block with a soft shimmer, static with reduced motion
- [x] The style guide page shows every badge tone with an icon, a plain card, a link card and skeletons, in both themes
- [x] Route-level browser tests cover: a link card is one link named by its content and reachable with Tab; a badge's label is readable text, not only colour
