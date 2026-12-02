# 02: Open a job application's detail page

**What to build:** From the list, a **User** opens any **Job Application** and sees its own page at its own URL: every field plus when it was created and last updated, a link back to the list, and an empty area where **Notes** will go. A **Job Application** that doesn't exist or isn't theirs shows a not-found state with a way back to the list. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 01 (See my job applications on the home page)
**Requires API:** the six statuses, `appliedOn`, `createdAt`, `updatedAt` and the `appliedOn,desc` default sort in the OpenAPI document (regenerate the API types once they exist)

**Status:** ready-for-agent

- [ ] Each list row links to the detail route for that **Job Application**
- [ ] The detail route shows company, position, **Status**, **Applied On**, salary, created and updated timestamps, using the domain formatting functions
- [ ] A link back to the list; an empty region reserved for **Notes**
- [ ] A 404 renders a not-found state with a link to the list; other errors show an error state with retry
- [ ] Route-level browser tests (MSW) cover: opening from the list; all fields shown; deep link to a detail URL; 404 state; error then retry
