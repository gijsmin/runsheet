# 01. Backend schema migration

## Goal

Add `users.email_verified_at` column and the `email_verifications`
table per spec §Data Model Changes.

## Dependencies

- Task 00.

## Scope

### `users.email_verified_at`

- `timestamptz NULL`, default `NULL`.
- Represents verification of the current `users.email` value only.
  Future email-change flows must clear it or set it only after
  confirming the new address.

### `email_verifications` table

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid FK `users.id` ON DELETE CASCADE | |
| `token_hash` | varchar(24) NOT NULL | truncated HMAC-SHA256 |
| `email_at_request_time` | text NOT NULL | normalized email at request time |
| `expires_at` | timestamptz NOT NULL | request + `EMAIL_VERIFICATION_TTL_HOURS` code constant (default 24h) |
| `requested_ip` | text NULL | best-effort |
| `requested_user_agent` | text NULL | best-effort |
| `consumed_at` | timestamptz NULL | |
| `superseded_at` | timestamptz NULL | |
| `created_at` | timestamptz NOT NULL DEFAULT now() | |

Indexes:

- `email_verifications_token_hash_idx`: UNIQUE on `(token_hash)` —
  global uniqueness across historical rows and fast consume.
- `email_verifications_user_active_idx`: UNIQUE partial on `(user_id)
  WHERE consumed_at IS NULL AND superseded_at IS NULL` — one active
  token per user.
- `email_verifications_user_id_idx`: regular index on `(user_id)`.
- `email_verifications_consumed_or_superseded_check`: CHECK
  `consumed_at IS NULL OR superseded_at IS NULL`.

Generate Drizzle migration with `pnpm db:generate`. No backfill —
existing users start with `email_verified_at = NULL`.

The active-token definition is exactly
`consumed_at IS NULL AND superseded_at IS NULL`. Validation separately
requires `expires_at > now()`, but expiry is not part of the partial
unique-index predicate so expired rows are superseded by new requests.

## Non-scope

- Token helper (task 02).
- Resolvers (task 03).

## Implementation Notes

- Drizzle migration filenames are sequentially numbered; let the
  generator pick the slot.
- The `varchar(24)` length is dictated by the truncated HMAC; if
  the helper changes width, update both at once.
- Use deterministic names for the indexes and check constraint above.
- The partial unique index predicate must exactly match the active-token
  definition: `consumed_at IS NULL AND superseded_at IS NULL`.
- Follow the repo's generated migration policy. Do not hand-edit SQL or
  migration metadata; generated SQL + snapshots/journal are committed.
- Follow the repo's rollback/down convention. Drizzle-generated
  migrations are the source of truth; do not invent a hand-written down
  migration unless the operating manual changes.

## Likely Files / Modules

- `apps/api/src/db/schema/users.ts` (add column)
- `apps/api/src/db/schema/email-verifications.ts` (new)
- `apps/api/src/db/schema/index.ts` (export)
- `apps/api/src/db/migrations/<NNNN>_*.sql` (generated)
- `apps/api/src/db/migrations/meta/_journal.json` and snapshots
  (generated)

## Acceptance Criteria

- Column + table exist in schema and migration.
- Migration applies cleanly on empty + populated databases.
- Generated migration and schema snapshot/types are updated per repo
  convention.
- `pnpm db:check` passes.
- No indexes or constraints beyond the documented set.

## Test Expectations

- Migration smoke test (existing CI infra).

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 02 wires the token helper and repo.
