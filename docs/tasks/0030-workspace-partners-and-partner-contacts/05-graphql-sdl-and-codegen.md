# 05. GraphQL SDL and codegen

Status: **not started**

## Spec Section

[0030 §API or Handler Changes](../../specs/0030-workspace-partners-and-partner-contacts.md) (SDL),
§Permissions, §Activity Log.

## Goal

Add the partner SDL — types, enums, filter (incl. the user-approved `type`), inputs, the
`partners`/`partner`/`partnerActivity` queries, and the 9 mutations — and run codegen so the resolver
types exist for Tasks 06–08.

## Dependencies

- 02 (enum value sets), 03 (tables exist; not strictly required for SDL but keeps types aligned).

## Scope

- **New `apps/api/schema/partner.schema.graphql`**:
  - `type Partner` — `id`, `name`, `type`, `status`, `website`, `emailDomain`, `phone`, `notes`,
    `contacts: [PartnerContact!]!`, `createdAt`, `updatedAt`. (An optional `contacts(filter:
    PartnerContactsFilter)` arg, mirroring `Guestlist.customFields`, is permitted — default returns
    all non-deleted incl. archived; see Task 06.) **Do not expose `archived_at`/`deleted_at`;**
    expose `status`.
  - `type PartnerContact` — `id`, `firstName`, `lastName`, `email`, `phone`, `role`, `notes`,
    `isPrimary`, `status`, `createdAt`, `updatedAt`.
  - `enum PartnerType` (ARTIST, AGENCY, CREW_COMPANY, SUPPLIER, SPONSOR, PRESS, SECURITY,
    HOSPITALITY, VOLUNTEER_ORGANIZATION, OTHER) — **all 10**; `enum PartnerStatus` (ACTIVE,
    ARCHIVED); `enum PartnerContactStatus` (ACTIVE, ARCHIVED).
  - `input PartnersFilter` — `status: PartnerStatus`, `search: String`, `includeArchived: Boolean =
    false`, **`type: PartnerType`** (user-approved server-side filter).
  - `input CreatePartnerInput` / `input UpdatePartnerInput` (patch-style) and
    `input CreatePartnerContactInput` / `input UpdatePartnerContactInput` — fields per Task 02. **No
    order/portal/token fields.**
  - Queries: `partners(workspaceId: ID!, filter: PartnersFilter): [Partner!]!` (bounded array),
    `partner(id: ID!): Partner`, and **`partnerActivity(partnerId: ID!, first: Int, after: String):
    ActivityConnection!`** (reuse the existing `ActivityConnection` from `activity.schema.graphql`).
  - Mutations (return the entity directly; errors thrown as `ApiError`): `createPartner`,
    `updatePartner`, `archivePartner`, `restorePartner`, `createPartnerContact`,
    `updatePartnerContact`, `archivePartnerContact`, `restorePartnerContact`,
    `setPrimaryPartnerContact`.
- Extend `Query` and `Mutation` in `apps/api/schema/root.schema.graphql`.
- Run **`pnpm codegen`**; commit the generated artifacts as produced (never hand-edit).

## Non-scope

- Resolver implementations (Tasks 06–08); permission/activity logic.
- Any orders/portal/token type or field.

## Implementation Notes

- Mirror `apps/api/schema/guestlist.schema.graphql` for structure (enums → types → inputs → query/
  mutation extensions).
- The GraphQL enums map to the snake_case DB enums via the mapper (Task 06); keep names aligned.
- `partnerActivity` is the designed Activity tab's data source — confirmed required because
  `workspaceActivity` has no target filter (see Task 01).

## Likely Files / Modules

- `apps/api/schema/partner.schema.graphql`, `apps/api/schema/root.schema.graphql`.
- Generated resolver types (produced by `pnpm codegen`).

## Acceptance Criteria

- [ ] `Partner`/`PartnerContact` types + 3 enums (PartnerType has all 10) defined; `archived_at`/
      `deleted_at` not exposed.
- [ ] `PartnersFilter` includes `status`, `search`, `includeArchived`, **`type`**.
- [ ] `partners`/`partner`/`partnerActivity` queries and the 9 mutations added; mutations return the
      entity directly; inputs contain no order/portal/token fields.
- [ ] `Query`/`Mutation` extended in `root.schema.graphql`.
- [ ] `pnpm codegen` run; `pnpm codegen:check` clean; generated files not hand-edited.

## Test Expectations

- [ ] Covered indirectly by Task 15 integration tests against the generated schema. SDL/codegen
      correctness is gated by `codegen:check` + `typecheck`.

## Validation

- [ ] `pnpm codegen` then `pnpm codegen:check`
- [ ] `pnpm typecheck`

## Permission / Security Notes

- SDL declares the surface only; authorization is enforced in the resolvers (Tasks 06–08) via
  `requireWorkspacePermission`. `partnerActivity` will require `partner.view` + `partner.activity.view`.

## Activity Logging Notes

- `partnerActivity` reads activity; it records none. Recording happens in Tasks 07/08.

## Handoff Notes

- Tasks 06–08 implement resolvers against these generated types; Task 09 derives gql.tada documents
  from this schema.
