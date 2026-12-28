# 12: Follow the latest login when two come in quickly from another tab

**What to build:** When two **Users** log in one after the other in another tab, this tab ends up as the one who logged in last, however quickly they follow each other. Until it knows who that is, it sends nothing in their name. Today it can show one **User**'s email and data while it holds the other's access token. See "Single refresh across requests and tabs" and "Ending a session" in the parent spec, `.scratch/auth/spec.md`, and `auth/06`, which built following a login.

**Blocked by:** `job-applications/14` (Leave for the list the moment a delete is confirmed)

**Status:** done

## What happens today

This tab is logged in as the first **User**. A login arrives from another tab, and this tab asks `GET /api/users/me` whose it is. Before the answer, a second login arrives. The tab takes the second token but sends no second request: it uses the first login's answer for both.

| Logins, in order          | The tab holds the token of | It shows                                                                         |
| ------------------------- | -------------------------- | -------------------------------------------------------------------------------- |
| same **User**, then other | the other **User**         | the first **User**'s email, no toast                                             |
| other **User**, then same | the first **User**         | the other **User**'s email, and "You logged in as <email> in another tab." twice |

Run in a throwaway browser test with the first request's answer held, on `041544a` (`main`) and on `f354f84` (`job-applications/14`), with the same result.

A session that ends while a tab on the login page is still asking who logged in loses the page to return to. Run with a logout in another tab, starting from `/login?returnPath=/?status=interview`: `041544a` (`main`) ends on `/login`, and `job-applications/14` on a return path that is the login URL itself.

A login doesn't wait for a refresh that is still running, as a logout does. Run on `ae6b0f7` with a refresh held in this tab while another **User** logged in in another one: when the refresh was then answered, the header showed the other **User**'s email and the next list request carried the first one's token. When it was refused, the logged-in header was gone.

## Rules this changes

- The parent spec's story 38: "no tab shows one **User**'s data under another's session". It stays, and gets its one limit written down: until the tab knows who logged in, the page still shows the data it had.
- The parent spec's "Single refresh across requests and tabs": a tab that receives a login asks whose it is. Now its other requests wait for that answer, and the latest login decides.
- The parent spec's "Single refresh across requests and tabs": "Every refresh, from any cause, and every logout runs inside one Web Lock". Every login now does too.
- The parent spec's "Auth middleware": a 401 is followed by one refresh and one retry. During a check the retry waits, and is dropped when the session ends; an earlier login's check that gets a 401 is neither refreshed nor retried.
- The parent spec's "Ending a session": login gets "the current location as the return path". On the login and register pages that is their own URL, so the return path it already has is kept instead.
- `docs/ui-behaviour.md`, "Notifications": a request that gets no answer says so in a toast or on its form. One dropped because the session ended says nothing.

## Decisions

1. **Requests wait until the tab knows who logged in.** From a login in another tab until its check is answered, no request to the API is sent except the check itself and the ones under `/api/auth/` ("Log out" and the refresh). That includes the second try after a 401. Meanwhile the page shows what it shows for any slow request.
2. **The same User**: what waited is sent, with the token the tab holds by then. The tab stays on its page, half-filled forms included, with no toast, or goes from the login page to its return path. Nothing on screen is asked for again: no other **User**'s answer can have reached it.
3. **Another User, or one the app can't confirm**: what waited is never sent, and nothing says so. Accepted: a save or delete confirmed in that moment is lost, with only "You logged in as <email> in another tab." to show for it, or no toast when the check failed.
4. **Two logins before the tab knows about either**: only the latest one's check counts, and what waits goes on waiting for that one. This tab's own login, by the form or after registering, counts too: it ends the wait at once, and a check still unanswered is dropped. So does a login that arrives while the tab is still starting up: its check is a request of its own, not the start-up's.
5. **The session ends while the tab is still asking**, by a logout in another tab, by this tab's own "Log out", or by expiring: the end of the session wins, the late answer moves the **User** nowhere and shows no toast, and what waited is never sent. `job-applications/14` built this for one login, without the waiting.
6. **A 401 on the check**: for the latest login, the request is sent again after a refresh, as today, and a refused refresh ends the session with "Your session expired. Log in again."; an earlier login's 401 is dropped like any other late answer.
7. **The page keeps the data it had until the check is answered**, though another **User** may have logged in. Accepted: hiding it would blank the page after every login in another tab, the same **User**'s included.
8. **An expired session is noticed later**: by the check itself, or by what waited once it is sent.
9. **A login waits for a running refresh**: it takes the same Web Lock as a refresh and a logout, and so does the automatic login after registering. A refresh, in any tab, then finishes before the login is sent, and one that waited behind a login uses the login's token. If the refresh gets no answer, the login is sent once it has failed. Accepted: logging in is slow while a refresh is.

## Acceptance criteria

- [x] From a login in another tab until its check is answered, the app sends no API request except that check and those under `/api/auth/`, the second try after a 401 included. This holds for a logged-in tab and for one on the login page
- [x] The same **User**: what waited is sent once, with the token the tab holds by then, and ends as it would have without the wait, toast included. The tab stays on its page with its half-filled forms, or goes from the login page to its return path
- [x] Another **User**, or a check that gets no answer or a 5xx: what waited is never sent, and shows no toast and no error about it. The tab goes home, with "You logged in as <email> in another tab." or, when the check failed, no toast, and home's own requests are sent
- [x] Two logins before the first check is answered: the latest one alone decides, in both orders. An earlier one's answer or failure, whenever it arrives, moves the **User** nowhere, shows no toast, lets nothing that waits through, leaves no data behind and doesn't change which **User** the tab remembers, also when the session ended and another began in between. At most one "You logged in as <email> in another tab." shows
- [x] Logging in or registering in this tab while a login from another tab is being checked: the tab ends up as the **User** who did, on their return path, with no toast about the other, whatever the check answers
- [x] A login from another tab while this one's start-up request for its own **User** is unanswered: the login's own check decides, and the start-up's answer changes nothing
- [x] The login request, after registering too, is sent under the shared Web Lock: while a refresh or a logout runs in any tab it waits, with the form's button loading as for any slow login, and it is sent whether that request succeeds, is refused or gets no answer
- [x] A token another tab shares after a refresh, arriving during a check, is not another login: the check still decides
- [x] The session ending while one or two logins are being checked, in each of the three ways: the tab stays on the login page, only the toast about the session itself shows, if it has one, and what waited is never sent
- [x] A session that ends while a tab on the login or register page is checking a login keeps the page to return to
- [x] A 401 on the latest login's check, with the refresh refused too, ends the session with "Your session expired. Log in again." and no other toast. A 401 on an earlier login's check sends no refresh and changes nothing
- [x] A **Job Application**'s delete sent before the logins and answered while they are checked shows its toast only once the latest login is known to be the **User** who confirmed it, also with another **User**'s login in between (`job-applications/14`, decision 11)
- [x] The parent spec (story 38, "Single refresh across requests and tabs", "Auth middleware", "Ending a session") and `docs/ui-behaviour.md` ("Notifications") say so
- [x] Route-level browser tests (MSW), with `src/test/otherTab.ts` playing the other tab and the current-**User** requests held, cover:
  - both orders of two logins: the email in the header, the toasts, and the token of every request sent (both fail on today's code)
  - a list view asked for while the check is held: no list request until the answer, then one with the right token; with another **User**'s login, none for that view
  - a **Job Application**'s delete confirmed, and a **Note** added, while the check is held: sent after the same **User**'s answer, and never after another **User**'s or a failed check, with no toast about it
  - a half-written **Note** still there after another **User**'s login and then the same one's
  - a request sent before the login and refused with a 401 during the check: its second try waits
  - a delete sent before two logins and answered while both are unchecked: no toast when the second is another **User**'s, the toast when only the first is
  - the latest check failing after an earlier one is answered with the same **User**
  - the session ending in each of the three ways while the check is held, and by a logout in another tab on the login and the register page, each with a page to return to. Expiring needs the check's own 401 with a refused refresh; the test `job-applications/14` added in `otherTabs.test.tsx` ends the session with a list request, which now waits, so it changes to that
  - a 401 on an earlier login's check
  - the login form, and registering, sent while the other tab holds the lock (`holdSessionLock`): no login request until it is released (fails on today's code)
  - the login form sent while another **User**'s check is held, and a login from another tab while the start-up's current-**User** request is held

## Comments

- Found by the code review of `job-applications/14`. Asked whether to write this ticket, accept the case for 14 and mark it done, then push the branch and open the pull request, the **User** answered "yes, write the auth ticket and open the PR".
- Offered a recommendation for each of the three open questions, the **User** answered "go with your recommendations for auth/12". They were: after another **User**'s login and then the same one's, stay on the page and ask for its data again; the end of the session wins; the 401 as in decision 6.
- Two more questions came from the review of the ticket. Offered a recommendation for each, keeping the data on screen while it is asked for again and accepting that a save in between goes out as the other **User**, the **User** answered "go with your recommendations". Told that the first goes against story 38, they answered "I would like to keep that auth rule I just don't know if it's possible in this case".
- Holding requests back was then tried in a throwaway version on `9789da4`. Between another **User**'s login and the same one's, a list request and a delete waited and went out with the right token, and a half-written **Note** stayed; with only another **User**'s login, a delete was never sent. Of the 50 existing tests run on it, the one named in the last criterion failed. Offered this in place of both answers, with decisions 3, 7 and 8 named as its costs, the **User** answered "go ahead". The version didn't try a request waiting on the login page, through a 401, through a failed check or through the end of the session.
- Decision 9 came from the review of this version of the ticket. Asked "Do you want logging in to wait for a running refresh?", with slow logins named as the cost, the **User** answered "yes".
- Compared with the written rules before coding: no conflicts beyond the rules named above.
- The ticket leaves open a login that arrives before the start-up has asked who its own **User** is, while it waits for the lock. Kept as today: the start-up's own request, sent with that login's token, is the check, nothing else is sent until it is answered, and the tab stays on the page it was opening with no toast. It has a test.
- Tests that pass on `b3d07cb` too, because the behaviour was already right there: the spinner while home asks again after a failed check, a page opened from the login page during a check, and an answer about another **User** after that session ended and the next began.
- The test `job-applications/14` added in `otherTabs.test.tsx` moved to `endSessionDuringCheck.test.tsx`, where the check's own 401 ends the session.
- The review found two gaps, each now with a test that failed before its fix: a **Job Application** loaded before the start-up knew its **User** stayed cached for another **User** who logged in in another tab; and right after a login in this tab, until its own **User** request was answered, a login in another tab was compared with the **User** from before it. That login now counts as another **User**'s, as for any **User** the tab never knew.
