# 03. Repository And Model Functions

## Objective

Add repository/model functions for reading and updating per-user email
preferences.

## Dependencies

- Task 01.
- Task 02.

## Files Likely Touched

- `apps/api/src/db/repositories/email-preferences.repo.ts` (new)
- `apps/api/src/db/repositories/index.ts`
- `apps/api/src/modules/email/preferences/model.ts` (new, if useful)
- `apps/api/src/modules/email/preferences/model.test.ts` (new)

## Steps

1. Add `createEmailPreferencesRepository`.
2. Add a read method for a user and a list of email types.
3. Add an upsert method that writes one or more configurable rows.
4. Ensure upsert updates both `enabled` and `updated_at`.
5. Register the repository in `createRepositories`.
6. Add a model/helper that merges catalog entries with DB rows:
   - missing row means enabled,
   - mandatory row always returns enabled,
   - stray disabled mandatory row is ignored.
7. Keep mandatory/configurable decisions in catalog/model code, not in
   the DB schema.

## Tests

Run targeted tests added in this task, for example:

- `pnpm --filter @runsheet/api test -- email-preferences`

Required cases:

- Missing row defaults to enabled.
- Configurable false row returns disabled.
- Configurable true row returns enabled.
- Mandatory false row is ignored and returns enabled.
- Upsert updates `updated_at`.

## Acceptance Criteria

- Repository follows local Drizzle repository patterns.
- Reads are scoped by `user_id`.
- Upserts are safe to call from GraphQL and unsubscribe route code.
- No default rows are required on user creation.

## Non-Goals

- GraphQL API.
- Unsubscribe route.
- Dashboard UI.
