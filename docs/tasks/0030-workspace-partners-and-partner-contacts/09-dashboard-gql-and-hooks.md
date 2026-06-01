# 09. Dashboard GraphQL documents, hooks, and permission helpers

Status: **not started**

## Spec Section

[0030 §UI Notes](../../specs/0030-workspace-partners-and-partner-contacts.md) (module `api/` hooks,
documents under `apps/dashboard/src/graphql/`).

## Goal

Add the gql.tada documents, the module `api/` hooks, and the `partner.*` permission affordance
helpers the partners surface consumes — so Tasks 10–14 are pure UI composition.

## Design Reference

- No visual surface in this task. Mirrors the data layer of
  `apps/dashboard/src/modules/workspaces/members/api/` and the gql.tada document organization under
  `apps/dashboard/src/graphql/`.

## Dependencies

- 05 (schema for gql.tada). Behavior validated once 06/07/08 land.

## Scope

- **gql.tada documents** under `apps/dashboard/src/graphql/` (queries/mutations/fragments):
  - Queries: `workspace-partners` (list, with `PartnersFilter`), `partner-detail` (incl.
    `Partner.contacts`), `partner-activity` (`partnerActivity`).
  - Fragments: `partner-row`, `partner-detail`, `partner-contact`.
  - Mutations: create/update/archive/restore partner; create/update/archive/restore/set-primary
    contact (9 total), each re-selecting the relevant fragment.
- **Module `api/` hooks** under `apps/dashboard/src/modules/partners/api/` (one per file), mirroring
  `members/api/`: `use-partners`, `use-partner-detail`, `use-partner-activity`, and the 9 mutation
  hooks. Reads pause when `workspaceId` is absent / the viewer lacks `partner.view`. Mutations map
  failures through the error→i18n map and `toast.error` (pattern from the roles module).
- **Permission helpers** in `apps/dashboard/src/lib/permissions.ts` keyed to the spec strings:
  `canViewPartners`, `canCreatePartners`, `canUpdatePartners`, `canArchivePartners`,
  `canRestorePartners`, `canViewPartnerContacts`, `canCreatePartnerContacts`,
  `canUpdatePartnerContacts`, `canArchivePartnerContacts`, `canRestorePartnerContacts`,
  `canViewPartnerActivity` — each `permissionKeys.includes("partner.…")`. **No hardcoded permission
  literals scattered across components.**

## Non-scope

- Any route/component/layout (Tasks 10–14). Visual states, forms, drawers.

## Implementation Notes

- gql.tada is the typed-document mechanism; reuse `@/lib/graphql` `graphql(...)` + fragment
  composition as in `graphql/queries/workspace-members.ts`.
- Keep hooks thin: query/mutation execution + `refetch` + error mapping. No business logic.

## Likely Files / Modules

- `apps/dashboard/src/graphql/{queries,mutations,fragments}/*partner*.ts`.
- `apps/dashboard/src/modules/partners/api/*.ts`.
- `apps/dashboard/src/lib/permissions.ts` (partner helpers).

## Acceptance Criteria

- [ ] gql.tada documents for list/detail/activity + 9 mutations, composed from fragments.
- [ ] `api/` hooks mirror `members/api/`; reads pause without `partner.view`; mutations map errors to
      `toast.error`.
- [ ] Permission helpers added keyed to `partner.*`; components consume helpers, not literals.

## Test Expectations

- [ ] Permission-affordance helper covered by Task 15 dashboard logic tests.

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm codegen:check` (gql.tada output in sync)

## Permission / Security Notes

- Client gating is **defense-in-depth only**; the backend (Tasks 06–08) is the source of truth.
  Helpers must use the exact `partner.*` keys (confirmed by `access-limited.png`, which names
  `partner.view`).

## Activity Logging Notes

- `use-partner-activity` reads `partnerActivity`; records nothing.

## Handoff Notes

- Task 10 consumes `use-partners` + permission helpers; Tasks 11–13 consume the mutation hooks; Task
  12 consumes `use-partner-activity`.
