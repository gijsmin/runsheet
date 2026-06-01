# 01. Data Model And Migration

## Objective

Add the `email_preferences` table with the exact MVP shape documented in
spec 0019.

## Dependencies

- Task 00.

## Files Likely Touched

- `apps/api/src/db/schema/email-preferences.ts` (new)
- `apps/api/src/db/schema/index.ts`
- `apps/api/src/db/migrations/*`
- `apps/api/src/db/migrations/meta/*`

## Steps

1. Add a Drizzle schema for `email_preferences`.
2. Use columns:
   - `user_id uuid not null references users(id) on delete cascade`
   - `email_type text not null`
   - `enabled boolean not null default true`
   - `updated_at timestamp with time zone not null default now()`
3. Add primary key `(user_id, email_type)`.
4. Export the table and inferred select/insert types from schema index.
5. Generate the migration.
6. Confirm the migration creates only the preference table and required
   constraints.
7. Do not backfill rows.

## Tests

Run:

- `pnpm db:generate`
- `pnpm db:check`

Additional repository tests are covered by task 13.

## Acceptance Criteria

- `email_preferences` exists with the exact columns and primary key.
- `users.id` cascade delete removes preference rows.
- No default preference rows are inserted.
- No unrelated schema changes are included.

## Non-Goals

- Repository methods.
- GraphQL API.
- Enqueue enforcement.
- Dashboard UI.
