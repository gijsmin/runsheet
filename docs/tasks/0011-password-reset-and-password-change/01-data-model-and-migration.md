# 01. Data model and migration

## Goal

Add the `password_resets` Drizzle schema, migration, and repository support for
hashed, single-use password reset tokens.

## Dependencies

- 0001 core foundation.
- Revised 0011 data-model decisions.

## Scope

- Add `apps/api/src/db/schema/password-resets.ts`.
- Re-export the schema from `apps/api/src/db/schema/index.ts`.
- Add `apps/api/src/db/repositories/password-resets.repo.ts`.
- Register the repository in `apps/api/src/db/repositories/index.ts`.
- Run `pnpm db:generate`.

The table stores:

- `id`
- `user_id`
- `token_hash varchar(24)`
- `expires_at`
- `used_at`
- `superseded_at`
- `created_at`

The table must not store the raw reset token, reset URL, or raw requested IP.

## Repository behavior

- `insertNew({ userId, tokenHash, expiresAt, now })`
- `findByTokenHash(tokenHash)`
- `markSupersededForUser({ userId, now })`
- `markUsedIfValidByHash({ tokenHash, now })`, implemented as a single
  conditional update returning the consumed row.

## Indexes and constraints

- Unique index on `(token_hash)`.
- Partial unique index on `(user_id)` where
  `used_at IS NULL AND superseded_at IS NULL`.
- CHECK `used_at IS NULL OR superseded_at IS NULL`.

Request-password-reset code must supersede all unused and unsuperseded rows,
including expired rows, before inserting a new row.

## Non-scope

- Token generation and hashing helpers.
- GraphQL resolver implementation.
- Email delivery.

## Acceptance Criteria

- Migration applies cleanly against a fresh DB.
- The table has no `requested_ip` column and no raw-token column.
- `markUsedIfValidByHash` returns a row only when the token is unused,
  unsuperseded, and unexpired.
- The partial unique index enforces one unused/unsuperseded reset row per user.

## Test Expectations

- Repository tests cover insert, lookup, supersede, atomic valid consume, expired
  rejection, used rejection, and superseded rejection.
