# 0012 Session Management Tasks

## Spec

[docs/specs/0012-session-management.md](../../specs/0012-session-management.md) — Status: shipped.

> Audit (2026-05-21): repository helpers, three GraphQL operations,
> Active sessions card, mapper, and tests are all landed. Status
> column below has been bulk-updated from `todo` to `shipped`.

## Overview

Spec 0012 exposes session visibility and revocation through GraphQL and adds
the Active sessions card to the global account dialog Sessions tab opened with
`?account=sessions`. Reuses the existing `auth_sessions` table; adds two
repository methods and three GraphQL operations.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-graphql-sdl.md](01-graphql-sdl.md) | Add `AuthSessionInfo`, `RevokeSessionPayload`, `RevokeAllOtherSessionsPayload`, the new Query / Mutation fields | 0001 | shipped |
| 02 | [02-repository-helpers.md](02-repository-helpers.md) | Add `listActiveByUser` and `revokeAllForUserExceptSession` to `authSessions` repo; pure-helper tests for `parseUserAgent` | 01 | shipped |
| 03 | [03-resolvers-and-mapper.md](03-resolvers-and-mapper.md) | Implement `myActiveSessions`, `revokeSession`, `revokeAllOtherSessions` resolvers + the `toAuthSessionInfo` mapper | 02 | shipped |
| 04 | [04-dashboard-graphql-and-hooks.md](04-dashboard-graphql-and-hooks.md) | gql.tada documents and hooks for the three operations | 01 | shipped |
| 05 | [05-active-sessions-card.md](05-active-sessions-card.md) | Render the Active sessions card in the account dialog Sessions tab with the documented per-row UI and confirm dialogs | 04, 0009 account dialog | shipped |
| 06 | [06-i18n-and-accessibility.md](06-i18n-and-accessibility.md) | `account.sessions.*` i18n keys; accessibility attributes | 05 | shipped |
| 07 | [07-backend-tests.md](07-backend-tests.md) | Backend integration tests for the three operations | 02, 03 | shipped |
| 08 | [08-dashboard-tests.md](08-dashboard-tests.md) | Dashboard pure-helper tests (UA parser, session-row formatting, error mapping) | 02, 05 | shipped |

## Dependency Graph

```
01 sdl
   └── 02 repository-helpers
         ├── 03 resolvers-and-mapper
         │     └── 07 backend-tests
         ├── 04 dashboard-graphql-and-hooks
         │     └── 05 active-sessions-card
         │           └── 06 i18n-and-accessibility
         └── 08 dashboard-tests
```

## Suggested Implementation Sequence

1. Land 01 + 02 + 03 + 07 in one PR (backend + tests).
2. Land 04 alone (documents + hooks).
3. Land 05 + 06 in one PR (UI + i18n).
4. Land 08 alongside 05.

## Cross-Spec Dependencies

- **Coordinates with 0011 task 08** — 0011 fills the Password tab in the same
  account dialog; 0012 fills the Sessions tab.
- **`revokeAllForUserExceptSession`** is required by 0011 task 03/04; whichever
  ships first owns the method. Coordinate to avoid duplication.

## Completion Checklist

- [ ] All eight task files written.
- [ ] `myActiveSessions` returns the caller's sessions only, marked
  with `isCurrent`.
- [ ] `revokeSession` revokes the caller's session and emits
  cookie-clear headers when the current session is targeted.
- [ ] `revokeAllOtherSessions` returns the count and preserves the
  current session.
- [ ] The Active sessions card in the account dialog Sessions tab renders the
  documented per-row UI with "This device" pill and confirm dialogs.
- [ ] No `auth_sessions.refresh_token_hash` leaks through GraphQL.
- [ ] IP addresses are returned in full when present.
