# 09: Count password length in characters, up to 128

**What to build:** The register form mirrors the backend's new password rule now that the API counts length in Unicode code points, 8 to 128, after NFC normalization. Today the form allows 8 to 72 and counts with Zod's `.min`/`.max`, which count UTF-16 units, so an emoji counts as two and a password like 37 × `é` passes the form but fails the backend. See the parent spec, `.scratch/auth/spec.md` ("Forms"), and ticket 07 (Register).

**Blocked by:** 07 (Register), and the API counting password length in characters, up to 128

**Status:** done

- [x] The password rule counts Unicode code points of the NFC-normalized password, 8 to 128, in the app's own wording ("Use at least 8 characters." / "Use at most 128 characters."); the "at least 8 characters" hint stays
- [x] The form sends the password exactly as typed: normalizing is the backend's job, and the backend normalizes on login too
- [x] The spec's "Forms" decision says 8 to 128 characters counted as Unicode code points, replacing "8 to 72"; the comment on the limits in `features/auth/domain/registerForm.ts` drops bcrypt
- [x] Route-level browser tests (MSW) on the register page: 128 code points is sent and 129 is refused without a request; 7 emoji (14 UTF-16 units) is refused and 8 emoji is sent; 37 × `é` is sent
- [x] Playwright e2e against the real backend: a **User** registers with a password of 37 × `é` and lands logged in

## Comments

Decided with the **User** on 2026-12-11, following NIST SP 800-63B Revision 4 within the scope of a portfolio project: no blocklist, the minimum stays 8, rate limiting is for later.

**2026-12-11, unblocked.** The API now accepts 8 to 128 characters (its docs say so), so only 07 (done) remains. The API has since started answering `429` on login and register; showing it is ticket 10.

**2026-12-12, implemented.** The installed Zod (4.6.x) already counts `.min`/`.max` in code points, so 7 emoji were refused before this change; the form now counts NFC code points itself, so it no longer depends on how Zod counts. The API's length message is now "length must be between 8 and 128 characters"; the test fixtures and the spec quote it.
