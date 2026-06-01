# 04. GraphQL Schema Resolvers Codegen

## Objective

Expose email preference query and mutation APIs for the authenticated
viewer.

## Dependencies

- Task 02.
- Task 03.

## Files Likely Touched

- `apps/api/schema/user.schema.graphql` or a focused email schema file
- `apps/api/src/modules/email/resolvers.ts` (new)
- `apps/api/src/modules/email/queries/my-email-preferences.ts` (new)
- `apps/api/src/modules/email/mutations/update-email-preferences.ts` (new)
- `apps/api/src/modules/email/module.ts`
- `apps/api/src/modules/resolvers.ts`
- `apps/api/generated/resolvers.ts`
- `apps/api/generated/type-defs.ts`
- `apps/api/generated/schema.graphql`

## Steps

1. Add GraphQL types:
   - `EmailPreference`
   - `EmailPreferenceCategory`
   - `EmailPreferenceInput`
   - `UpdateEmailPreferencesInput`
2. Add `Query.myEmailPreferences`.
3. Add `Mutation.updateEmailPreferences`.
4. Use `String` for `emailType`, not a GraphQL enum.
5. Require authenticated user for both operations.
6. Query returns the full active catalog merged with the viewer's rows.
7. Mutation validates:
   - max 50 entries,
   - no duplicate `emailType` values,
   - no unknown types,
   - no mandatory types.
8. Mutation upserts configurable rows and returns the refreshed full
   catalog.
9. Use `ApiError("INVALID_INPUT", ...)` for invalid input cases.
10. Run codegen.

## Tests

Run:

- `pnpm codegen`
- `pnpm codegen:check`

Integration coverage is completed in task 13. Required cases there:

- unauthenticated query/mutation rejected,
- query returns mandatory enabled,
- duplicate mutation input rejected,
- unknown type rejected,
- mandatory type rejected,
- valid configurable update returns refreshed catalog.

## Acceptance Criteria

- Dashboard can query and mutate preferences without workspace
  permission keys.
- Generated GraphQL artifacts are updated.
- Error codes follow existing `INVALID_INPUT` conventions.

## Non-Goals

- Dashboard documents/hooks.
- Enqueue enforcement.
- Unsubscribe route.
