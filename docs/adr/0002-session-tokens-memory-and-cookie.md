# Access token in memory, refresh token in an httpOnly cookie

The access token is kept only in JavaScript memory and sent as a Bearer header. The refresh token is never visible to JavaScript: the backend's browser-specific auth endpoints (`/api/auth/web/*`) set it as an httpOnly, `SameSite=Strict` cookie, and on page load the app calls `web/refresh` to get a fresh access token. **Refresh Tokens** are single-use, and **Token Reuse** (including losing a race to use one) revokes the whole **Token Family**, so every refresh, across all tabs, runs under one Web Lock (`navigator.locks`), and the winning tab shares the new access token over a `BroadcastChannel`.

## Considered Options

- **Both tokens in `localStorage`**: simplest and very common, but any injected script can steal a long-lived refresh token and keep using it after the tab is closed.
- **A backend-for-frontend holding all tokens server-side**: strongest, but adds a server this project doesn't otherwise need.
