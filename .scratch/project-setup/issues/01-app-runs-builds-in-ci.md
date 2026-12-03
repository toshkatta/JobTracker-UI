# 01: The app runs, builds and is built in CI

**What to build:** A developer clones the repo, installs, runs the dev server and sees a placeholder JobTracker home page served by file-based TanStack Router, with a TanStack Query client provided at the root. The production build passes locally and in a GitHub Actions workflow on every push and pull request. The repo is laid out by feature as ADR 0001 describes, the Node version is pinned, Dependabot keeps npm packages and Actions current, and the README explains what the app is and how to run it. See the parent spec, `.scratch/project-setup/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Scaffolded from the latest `create-vite` `react-ts` template; template demo content removed; the licence, `CLAUDE.md`, `GLOSSARY.md`, `docs/` and `.scratch/` are untouched
- [ ] Node 26 pinned for local use and in the package's engines field; npm lockfile committed
- [ ] Folder skeleton follows ADR 0001 (app, routes, features, shared)
- [ ] TanStack Router file-based routing via its Vite plugin, with the generated route tree committed; a placeholder home route renders
- [ ] A TanStack Query client is provided at the app root; React Hook Form, Zod, `react-datepicker`, `date-fns` and `sonner` are installed
- [ ] `npm run dev` serves the placeholder home page; `npm run build` and `npm run preview` work
- [ ] A GitHub Actions workflow on push and pull request runs a `build` job using the pinned Node version with npm caching
- [ ] Dependabot configured for weekly npm and GitHub Actions updates
- [ ] README covers purpose, prerequisites, running the dev server (open it at `http://localhost:<port>`, never a LAN IP or custom hostname, because the backend's `Secure` refresh cookie only works over plain HTTP on `localhost`), the scripts so far and a CI badge
