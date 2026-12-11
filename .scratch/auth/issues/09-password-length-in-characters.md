# 09: Count password length in characters, up to 128

**What to build:** The register form mirrors the backend's new password rule once the backend counts length in Unicode code points, 8 to 128, after NFC normalization (backend ticket `password-standard/01`, in the backend repo). Today the form allows 8 to 72 and counts with Zod's `.min`/`.max`, which count UTF-16 units, so an emoji counts as two and a password like 37 × `é` passes the form but fails the backend. See the parent spec, `.scratch/auth/spec.md` ("Forms"), and ticket 07 (Register).

**Blocked by:** 07 (Register), and backend `password-standard/01` (Hash passwords with Argon2id and count their length in characters), merged in the backend repo

**Status:** ready-for-agent

- [ ] The password rule counts Unicode code points of the NFC-normalized password, 8 to 128, in the app's own wording ("Use at least 8 characters." / "Use at most 128 characters."); the "at least 8 characters" hint stays
- [ ] The form sends the password exactly as typed: normalizing is the backend's job, and the backend normalizes on login too
- [ ] The spec's "Forms" decision says 8 to 128 characters counted as Unicode code points, replacing "8 to 72"; the comment on the limits in `features/auth/domain/registerForm.ts` drops bcrypt
- [ ] Route-level browser tests (MSW) on the register page: 128 code points is sent and 129 is refused without a request; 7 emoji (14 UTF-16 units) is refused and 8 emoji is sent; 37 × `é` is sent
- [ ] Playwright e2e against the real backend: a **User** registers with a password of 37 × `é` and lands logged in

## Comments

Decided with the **User** on 2026-12-11, following NIST SP 800-63B Revision 4 within the scope of a portfolio project: no blocklist, the minimum stays 8, rate limiting is for later. The backend ticket records the reasons.

**2026-12-11, unblocked.** Backend `password-standard/01` merged as PR #17 in the backend repo, so only 07 (done) remains. The backend has since added rate limiting too; showing its 429 is ticket 10.
