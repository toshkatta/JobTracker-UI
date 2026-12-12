# 02: A screen for URLs the app doesn't have

**What to build:** When the **User** opens a URL that no route matches, they see the app's own not-found screen, built from the shared building blocks, instead of TanStack Router's default `<p>Not Found</p>` and its console warning that no `notFoundComponent` is configured. The design spec relies on this: in a production build, `/style-guide` "falls through to the not-found handling" (`.scratch/design/spec.md`). This does not apply to a missing **Job Application** or **Note**. Those still redirect with a toast (job-applications spec, "Not found").

**Blocked by:** 01 (A screen for errors nothing else handles): this reuses its router factory and the screen's two forms

**Status:** wontfix

## Open questions

1. **Where the handling sits.** Use `defaultNotFoundComponent` on the router factory, like `01`'s error boundary, so an unknown URL under a layout keeps the header. Alternatively, use `notFoundComponent` on the root route only.
2. **What the screen says and offers.** The heading, the line, and whether it gets the home link, a reload, or both.
3. **Logged out.** An unknown URL opened while logged out matches no route under `_session`, so it never gets the session check. Should it show the screen anyway, or send the **User** to login first?

## Comments

- **Duplicate, so wontfix.** This ticket was wrong to say no spec covers unknown URLs. The job-applications spec ("Routes", story 38) already says: a URL that matches no route redirects home, replacing the URL, with the info toast "That page doesn't exist."; a logged-out visitor goes through login first. `job-applications/02` builds it, which also covers a production build's `/style-guide`.
