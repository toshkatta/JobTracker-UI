# Feature folders and no global store

Code is grouped by feature (`features/<name>/{domain,api,ui}`) rather than by layer across the whole app, and there is no Redux or other global store. Nearly all state here is server data, which TanStack Query caches. List filters, sorting and paging live in typed router search params, the session lives in a small auth module, and everything else is component state. Inside a feature, imports flow only `ui → api → domain`, and features reach each other only through their `index.ts`.

## Considered Options

- **Layered DDD with Redux** (views / infrastructure API clients / store slices, selectors and middleware / domain): familiar, but with server state in TanStack Query the store layer would hold almost nothing and mostly duplicate the query cache.
- **RTK Query**: a good server-cache tool, but it brings Redux along for a project that has no other use for it.
