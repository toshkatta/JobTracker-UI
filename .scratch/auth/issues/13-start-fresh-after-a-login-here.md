# 13: Start fresh when a login here follows another User's

**What to build:** When a **User** logs in with this tab's form after another **User** logged in in another tab, nothing the tab loaded for that other **User** stays, even if the tab never learned who they were. Today their **Job Application** can stay on screen under the new **User**'s email. See "Single refresh across requests and tabs" and "Ending a session" in the parent spec, `.scratch/auth/spec.md`, and `auth/12`, which built the rest.

**Blocked by:** nothing

**Status:** done

## What happens today

Run in a throwaway browser test on `c91ceee` (`main`):

1. The tab shows a **Job Application** of the first **User**. A logout in another tab sends it to the login page.
2. The second **User** submits the login form. The login waits, because another tab holds the session lock.
3. The first **User** logs in again in another tab. The check of who they are is answered with a 500, so this tab goes home and asks again who they are. That second request isn't answered yet.
4. Going back two pages in the tab's history opens the **Job Application**. It is requested with the first **User**'s token.
5. The form's login is answered.

| Then                                                        | What the tab does                                                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| until the second request from step 3 is answered            | shows an empty page, and doesn't ask who the second **User** is                                                                      |
| once it is, with the first **User** or a 5xx                | shows the first **User**'s **Job Application** under the second one's email, with "Edit" and "Delete"                                |
| for as long as the test watched after that (over 2 seconds) | keeps showing it, and never asks for that **Job Application** with the second **User**'s token; only its **Notes** are asked for     |

It ends the same way when:

- the **Job Application** from step 4 is answered only after the form's login
- the second **User** registers instead, through the login page's "Create an account" link. Step 4 is then three pages back

Without step 4, nothing of the first **User** shows, but the second one still waits for the second request from step 3 before seeing their email. When step 4 is answered with 404, its toast, "Couldn't find that job application. It may have been deleted.", is still there after the login.

The cause, from the code: a login here throws away what the tab holds only when the tab knows whose it is (`startOverAsUserLoggedInHere` in `useFollowSessionEvents.ts`).

## Rules this changes

None. It makes the app keep three that are already written:

- the parent spec's story 38: "no tab shows one **User**'s data under another's session"
- the parent spec's "Single refresh across requests and tabs": "a login in this tab itself ends the wait at once"
- `docs/ui-behaviour.md`, "Notifications": when a session ends, every toast goes, so that the next **User** doesn't see what the last one did

## Decisions

1. **A login here always starts fresh** when another tab had logged this one in: whatever the tab holds or is still loading for the other **User** is dropped, and their toasts go, whether or not the tab knows who they are.
2. **The new User is asked for at once**, without waiting for an unanswered request about the other one. That request's late answer or failure changes nothing on screen.
3. **The page on screen after the login asks for its own data**, with the new **User**'s token, and each answer ends as it does after any login. For a **Job Application**: a 404 leaves for the list with its toast, a 5xx shows "Couldn't load this job application." and no answer shows "Can't reach the server. Check your connection.", both with "Try again".
4. **When the request for the new User fails**, the app's error screen shows, as today.
5. **While the new User is still being asked for**, a logout or another login in another tab, or the session expiring, wins, as in `auth/12` (decisions 4 to 6): the tab goes to the login page, or home as whoever logged in last. Expiring is a 401 on the new **User**'s request with a refused refresh, and says "Your session expired. Log in again."

Tried in a throwaway version in which `startOverAsUserLoggedInHere` always calls `markSessionEnded`, and calls `startCacheOver` in the case it skips today. Every case above ended as decided: both orders of step 4's answer, registering, the four failures, a late 200 and a late 500 about the first **User**, step 4's toast, and, while the new **User** was being asked for, a logout in another tab, a third **User**'s login there and the session expiring. The 106 tests in the six test files about logins and other tabs passed on it.

## Acceptance criteria

- [x] After a login in this tab, by the form or after registering, nothing loaded with another **User**'s token shows, also when it is answered after the login, and also when the tab never learned who that **User** was. No toast about that **User**'s data stays
- [x] The new **User** is asked for as soon as the login is answered, and their email and page show while a request about the other **User** is still unanswered. That request's answer or failure, whenever it arrives, changes nothing on screen
- [x] The page on screen asks for its data with the new **User**'s token. A 404, a 5xx, no answer, and a failed request for the new **User** end as decisions 3 and 4 say
- [x] A logout or a login in another tab, or the session expiring, before the new **User** is known ends as decision 5 says
- [x] The parent spec's "Single refresh across requests and tabs" says that a login in this tab drops what was loaded for another **User**, known or not
- [x] Route-level browser tests (MSW), next to those in `logInDuringCheck.test.tsx`, follow the steps above, with `holdSessionLock` holding the form's login, the check answered with a 500 and the second request held. They cover:
  - the **Job Application** answered before the form's login, and after it: never shown to the second **User**, and asked for with their token (both fail on today's code)
  - the same after registering, with step 4 three pages back (fails on today's code)
  - the second **User**'s email showing while the second request is held, with the tab left on home (fails on today's code), and still showing once that request is answered, and once it fails
  - the second **User**'s own request for the **Job Application** answered with a 404, a 500 and not at all (all fail on today's code, which never sends it), and a 500 for the second **User**
  - step 4 answered with a 404: its toast shows before the form's login is answered and is gone right after (fails on today's code). The second **User**'s own request for the **Job Application** is held meanwhile, because its 404 raises the same toast
  - while the second **User** is being asked for: a logout in another tab, a third **User**'s login there, and a 401 with a refused refresh. These end the same way on today's code, which asks for the second **User** only once the request from step 3 is answered

## Comments

- Found while planning what comes after `notes/11`. Offered as a small ticket, the **User** answered "go with your recommendations, and write the auth ticket too".
- The review of the ticket found that it didn't say what happens to toasts, or while the new **User** is being asked for. Both follow rules already written, so the **User** wasn't asked. The cases it named were then run, on `main` and on the throwaway version.
- Compared with the written rules before coding: no conflicts.
- The tests are in a file of their own, `logInOverUnknownUser.test.tsx`, beside `logInDuringCheck.test.tsx`: they share the setup of the steps above. Run on `70bfb74`, 10 of the 15 failed, each at the assertion for its own behaviour. The 5 that passed there end the same way on it: a 500 for the second **User**, a logout in another tab, the session expiring, a third **User**'s login, and a login here while the app's error screen shows because the first **User** couldn't be loaded. The review asked for that last one; the ticket doesn't list it.
