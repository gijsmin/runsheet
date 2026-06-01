# 02. Backend schema migration

## Goal

Add the `email_change_requests` table per spec §Data Model
Changes.

## Dependencies

- Task 01.

## Scope

### `email_change_requests` table

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid FK `users.id` ON DELETE CASCADE | |
| `old_email` | text NOT NULL | normalized snapshot |
| `new_email` | text NOT NULL | normalized requested email |
| `token_hash` | varchar(24) NOT NULL | truncated HMAC-SHA256 (reuses 0017 helper) |
| `expires_at` | timestamptz NOT NULL | request + `EMAIL_CHANGE_TTL_HOURS` (default 24h) |
| `requested_ip` | text NULL | best-effort |
| `requested_user_agent` | text NULL | best-effort |
| `consumed_at` | timestamptz NULL | |
| `cancelled_at` | timestamptz NULL | |
| `superseded_at` | timestamptz NULL | |
| `created_at` | timestamptz NOT NULL DEFAULT now() | |

Indexes:

- UNIQUE partial on
  `(user_id) WHERE consumed_at IS NULL AND cancelled_at IS NULL AND superseded_at IS NULL`
  — one active request per user.
- Index on `(token_hash)` — fast consume.

Generate Drizzle migration with `pnpm db:generate`. No backfill.

## Non-scope

- Token helper (task 03).
- Resolvers (tasks 04–06).

## Likely Files / Modules

- `apps/api/src/db/schema/email-change-requests.ts` (new)
- `apps/api/src/db/schema/index.ts` (export)
- `apps/api/src/db/migrations/<NNNN>_*.sql` (generated)

## Acceptance Criteria

- Table exists with documented schema and indexes.
- Migration applies cleanly.

## Test Expectations

- Migration smoke test.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 03 wires token helpers.
