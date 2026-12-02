# The API is always called same-origin, at `/api`

The app calls the API only through the relative path `/api`, never a configurable absolute URL, and the backend has no CORS configuration. In development the Vite dev server proxies `/api` to `API_PROXY_TARGET`; any future hosting must do the same with a reverse proxy or a static host's rewrite rule. Same-origin is what lets the refresh cookie be `SameSite=Strict` without CORS-with-credentials, while the two repos stay fully independent.
