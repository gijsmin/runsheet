# 00. Decisions And Spec Cleanup

## Objective

Lock the remaining deployment decisions and align reference docs before
implementation work starts. This task is docs-only and should not change
application behavior.

## Dependencies

- None.

## Files Likely Touched

- `docs/specs/0018-google-oauth-social-sign-in.md`
- `docs/dev/auth.md`
- `docs/domains/users-roles-and-permissions.md`
- `docs/domains/activity.md`
- `docs/specs/0019-transactional-email-preferences.md` if the email-type
  catalog is being maintained in the same branch.

## Steps

1. Confirm the production enablement choice:
   - Decision: no `GOOGLE_OAUTH_ENABLED` feature flag. Production boot
     requires Google OAuth env unconditionally once the OAuth code ships.
2. Confirm CSP ownership:
   - Recommended: OAuth tasks document CSP requirements and leave CSP
     report-only/enforcement to a standalone security PR.
   - If OAuth owns CSP, task 02 must keep it report-only by default.
3. Update `docs/dev/auth.md` with the planned Google OAuth surface:
   - two REST routes only,
   - server-side one-time state,
   - no GraphQL OAuth start/sign-in mutation,
   - no unauthenticated email-based merge,
   - link/unlink security emails,
   - avatar import post-transaction.
4. Update `docs/domains/users-roles-and-permissions.md` with product-level
   identity behavior:
   - users may have password and Google identities,
   - Google `sub` is the OAuth identity key,
   - invitation acceptance via Google still enforces invitation email match,
   - frontend guards are convenience only.
5. Update `docs/domains/activity.md` only if needed to clarify that
   user-scoped identity link/unlink events are structured-log-only in MVP.
6. If 0019 is active, ensure
   `system.google_identity_linked.v1` and
   `system.google_identity_unlinked.v1` are listed as mandatory security
   emails.

## Tests

- Docs-only task. Run:
  - `rg -n "startConnectGoogleIdentity|connectGoogleIdentity|signInWithGoogle|state cookie route|Three new REST|three new REST" docs/specs/0018-google-oauth-social-sign-in.md docs/tasks/0018-google-oauth-social-sign-in`
  - Expected: no stale references except deliberate explanations that no
    such mutation/route exists.

## Acceptance Criteria

- The two deployment decisions are recorded.
- Reference docs do not contradict spec 0018.
- Stale naming from the earlier draft is removed.
- No application code is changed.

## Non-Goals

- Implementing OAuth routes, state storage, GraphQL, dashboard UI, CSP,
  or emails.
- Changing the MVP scope.
