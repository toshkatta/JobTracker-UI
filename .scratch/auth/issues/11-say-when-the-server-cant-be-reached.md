# 11: Say when the server can't be reached on login or register

**What to build:** When login or register gets no answer at all, the **User** sees "Can't reach the server. Check your connection." instead of the general server-error message. Today both forms treat no answer like a 5xx and say "Something went wrong and you weren't logged in. Try again in a moment." (register: "…your account wasn't created…"). That points the **User** at the server when their own connection is the likely cause. The text is the app-wide one from `docs/ui-behaviour.md`, "Notifications". See the parent spec, `.scratch/auth/spec.md` ("Server errors on forms").

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Login with no answer shows the form-level message "Can't reach the server. Check your connection."; the fields keep what was typed
- [ ] Register with no answer shows the same message; a 5xx keeps the general message on both forms
- [ ] Register's automatic login with no answer still counts as a failed automatic login (spec, "Register flow"): the login page with the "Your account was created" toast, unchanged
- [ ] Route-level browser tests (MSW, `Response.error()`): `login.test.tsx`'s "shows a general message when the server is unreachable" and `register.test.tsx`'s "is unreachable" case expect the new text; a 500 on each form still shows the general message. Both fail on today's code
