# 04. GraphQL SDL + codegen

## Spec Section

[0026 §API or Handler Changes](../../specs/0026-guestlists-and-custom-fields.md).

## Goal

Add the SDL definitions for `Guestlist`, `CustomField`, their enums, inputs, queries, and mutations, then regenerate the API + dashboard codegen artifacts.

## Dependencies

- 02 (validation enums for cross-reference of value strings).
- 03 (schema exists so mappers can pull types).

## Scope

- New file `apps/api/schema/guestlist.schema.graphql`:
  - `type Guestlist` (id, event, name, slug, codePrefix, description, color, sortOrder, status, briefingTemplateId, customFields: [CustomField!]!, createdAt, updatedAt).
  - `type CustomField` (id, label, key, type, required, sticky, sortOrder, description, options, defaultValue, portalEditable, status).
  - Enums: `GuestlistStatus`, `CustomFieldType`, `CustomFieldStatus` (UPPER_SNAKE per Yoga convention).
  - Inputs: `CreateGuestlistInput`, `UpdateGuestlistInput`, `ReorderGuestlistsInput`, `CreateCustomFieldInput`, `UpdateCustomFieldInput`, `ReorderCustomFieldsInput`.
  - Do not expose attendee-count placeholder fields; attendee counts are owned by the future Attendees spec.
  - Expose `briefingTemplateId` as nullable output only. Do not include it in guestlist create/update inputs in this spec.
- Extend `apps/api/schema/root.schema.graphql`:
  - `Query`: `guestlists(eventId: ID!, includeArchived: Boolean): [Guestlist!]!`, `guestlist(id: ID!): Guestlist`.
  - `Mutation`: createGuestlist, updateGuestlist, archiveGuestlist, restoreGuestlist, reorderGuestlists, createCustomField, updateCustomField, archiveCustomField, restoreCustomField, reorderCustomFields.
- Run `pnpm codegen`; commit `@generated/resolvers`, `@generated/type-defs`, `apps/api/generated/schema.graphql`, `apps/dashboard/graphql-env.d.ts`.

## Non-scope

- Resolver bodies (Task 05).
- DataLoader implementations (Task 05).
- Dashboard documents (Task 07).

## Implementation Notes

- Follow the SDL conventions in existing schema files (e.g. `apps/api/schema/event.schema.graphql`).
- `Guestlist.customFields` is resolved via DataLoader in Task 05.
- SDL must not expose internal delete markers (`deleted_at`) unless product explicitly needs them; archived/restored is the surfaced lifecycle.
- Nullable update input fields use the generated GraphQL convention where omitted fields mean "leave unchanged" and explicit `null` clears nullable values. Validation in Task 02/05 enforces which nullable values are clearable.
- Do NOT hand-edit generated files; regenerate with `pnpm codegen`.

## Likely Files / Modules

- `apps/api/schema/guestlist.schema.graphql` (new).
- `apps/api/schema/root.schema.graphql` (extend).
- Generated: `apps/api/generated/`, `apps/dashboard/graphql-env.d.ts`.

## Acceptance Criteria

- SDL parses cleanly; `pnpm codegen:check` clean (no drift).
- New types/inputs/queries/mutations available in generated `Resolvers` / `Query` / `Mutation` types.
- `pnpm typecheck` clean.

## Test Expectations

- No tests in this task; SDL changes are verified by codegen + downstream resolver tests in Task 05.

## Permission / Security Notes

- SDL must not expose `deleted_at`; archived is surfaced through `status`.

## Activity Logging Notes

- None in SDL.

## Handoff Notes

- Task 05 imports `MutationResolvers["createGuestlist"]` etc. from `@generated/resolvers`.
- Task 07 uses the resulting `graphql-env.d.ts` to type-check dashboard documents.
