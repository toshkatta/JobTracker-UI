# 02: One command runs every static check, locally and in CI

**What to build:** A developer runs `npm run check` and gets a single pass or fail covering oxlint, stylelint, Prettier and TypeScript. The same command runs as a `check` job in CI. Plain CSS is in place: a global reset, an empty design-token stylesheet of custom properties, and a CSS Module styling the placeholder page, so stylelint has real CSS to check. See the parent spec, `.scratch/project-setup/spec.md`.

**Blocked by:** 01 (The app runs, builds and is built in CI)

**Status:** ready-for-agent

- [ ] oxlint configured with the react, react-hooks, jsx-a11y, typescript and import plugins; generated files excluded; it bans type assertions except `as const`, `any`, the non-null `!`, and default exports outside tool config files (`CODING_STANDARDS.md`)
- [ ] stylelint extends the standard config, with camelCase CSS Module class names allowed
- [ ] Prettier formats TS/TSX, CSS, JSON and Markdown; generated files excluded; no oxlint rule conflicts with Prettier
- [ ] `@ianvs/prettier-plugin-sort-imports` sorts imports: Node built-ins, packages, `@/` imports, relative imports, CSS last
- [ ] The `@/` alias points at `src` in TypeScript and Vite; the placeholder page imports through it
- [ ] Scripts: `lint`, `lint:css`, `format`, `format:check`, `typecheck`, and `check` running the four checks
- [ ] Global reset and an empty token stylesheet exist; the placeholder page uses a CSS Module
- [ ] `npm run check` passes on a clean tree
- [ ] `npm run check` fails on one deliberately planted error of each kind (oxlint, including an `as` cast and a default export; stylelint; Prettier, including unsorted imports; TypeScript); the planted errors are not kept
- [ ] CI gains a `check` job
- [ ] README documents the scripts; `CLAUDE.md` says to run `npm run check` before finishing work
