# 04. Remove the guestlist briefing-template column and its usages (0038A)

## Objective

Complete the clean removal of `guestlists.briefing_template_id` / `Guestlist.briefingTemplateId`: delete
every live code reference now that `template_assignments` is the source of truth and the resolver (03) +
seam (05) + assignment API (06) are in place. No compat field, no dual-write — full removal (or, only if
a caller truly blocks it, a short-lived internal shim explicitly marked for immediate removal). Lands
together with task 02 (which drops the DB column + Drizzle field in the migration).

## Scope (direct removal/refactor)

1. **Repository fields:** `CreateGuestlistInput` / `UpdateGuestlistInput` `briefingTemplateId`; the `write.ts` patch branch; the mapper field.
2. **GraphQL:** remove `briefingTemplateId` from `Guestlist`, `CreateGuestlistInput`, `UpdateGuestlistInput` (SDL + regenerate).
3. **Mutation validation:** remove the `assertSelectableBriefingTemplate` write path in create/update-guestlist.
4. **Dashboard:** remove the old guestlist briefing-template selector (briefing assignment now lives in the matrix, task 07).
5. **Tests:** update/remove tests that expect the old field.
6. **Repo-wide search/removal verification** (see Acceptance + spec "Post-0038A search/removal requirement").

## Files likely touched

- `packages/database/src/repositories/guestlists/{types,write}.ts`; `apps/api/src/modules/guestlists/mapper.ts`.
- `apps/api/schema/guestlist.schema.graphql` (+ regenerate `apps/api/generated/**`, `graphql-env.d.ts`).
- `apps/api/src/modules/guestlists/mutations/{create,update}-guestlist.ts`; `apps/api/src/modules/templates/helpers/briefing.ts` (`assertSelectableBriefingTemplate` — remove or repurpose for the assignment write path in 06).
- `apps/dashboard/src/modules/guestlists/components/guestlist-detail-panel/details-tab-panel.tsx` + `lib/guestlist-detail-form.ts(.test.ts)` + gql fragment.
- Any `*.test.ts` referencing `briefingTemplateId`.

## Implementation steps

1. Remove the field from repo input/output types + mapper + `write.ts` patch.
2. Remove the GraphQL field/inputs; `pnpm codegen`; fix type fallout.
3. Remove the guestlist-mutation briefing validation/write path.
4. Remove the dashboard guestlist briefing selector + its form state/tests.
5. Run the repo-wide search (below) and clear every live hit.

## Acceptance criteria

- [ ] No live code reads or writes `guestlists.briefing_template_id` / `briefingTemplateId` (schema, repo, GraphQL, resolvers, dashboard, tests) — only migration/backfill history may reference it.
- [ ] `Guestlist` type + `Create/UpdateGuestlistInput` no longer expose `briefingTemplateId`; `codegen:check` clean.
- [ ] The old dashboard guestlist briefing selector is gone; briefing assignment is done via the matrix (07).
- [ ] `pnpm typecheck` + `pnpm test` green after removal; no compat field/shim remains (or a shim is explicitly marked for immediate removal).

## Tests

- Covered in task 08 (the search/removal assertions + green build). Update guestlist tests here as usages are removed.

## Dependencies

- **Depends on:** 02 (migration + schema field), 03 (resolver), 05 (seam off the column), 06 (assignment API replaces the guestlist field). **Lands with:** 02. **Blocks:** 08.

## Non-goals

- The assignment API itself (06); the dashboard matrix (07); segments (0038B/C).

## Safety checks

- **Full removal**, not a compat field — any temporary shim is explicitly marked for immediate removal.
- Do not re-introduce a dual-write or a `briefing_template_id` read anywhere.
- Workspace isolation preserved; never expose `access_key`.
- Coordinate with 02 so the DB column drop + schema field removal + usage removal land together (build stays green).
