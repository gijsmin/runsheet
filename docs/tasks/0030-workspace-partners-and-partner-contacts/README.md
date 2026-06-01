# 0030 Workspace Partners and Partner Contacts Tasks

## Spec

[docs/specs/0030-workspace-partners-and-partner-contacts.md](../../specs/0030-workspace-partners-and-partner-contacts.md)
— Status: **draft**.

> **Planning note.** Spec `0030` is still `draft` and lists open questions, so the entries below are
> framed as **assumptions + recommended defaults to confirm**, not resolved decisions. Task 01
> captures them as a readiness/decision gate. The spec `draft → approved` promotion and any
> domain-doc alignment (e.g. adding `partner.contacts.restore` to `docs/domains/partners.md`,
> correcting the `files.ts` partial-index reference, documenting the `partnerActivity` query) are a
> **separate, human-approved step** handled outside this task plan; no `## Approval Record` block is
> added here yet.

## Overview

Spec 0030 introduces the **workspace-scoped** partner record and its directly-owned partner
contacts, across the database, API, and dashboard:

- Three new enums (`partner_type` [10 values], `partner_status`, `partner_contact_status`) and two
  new tables (`partners`, `partner_contacts`) under `packages/database/src/{enums,schema}/`, with
  repository factories carrying batch lookups, a `clearPrimaryForPartner` helper, and a **partial
  unique index** enforcing at most one active, non-deleted primary contact per partner.
- New Zod input schemas in `@runsheet/validation`.
- New API module `apps/api/src/modules/partners/` (one resolver per file) with SDL, DataLoaders, the
  `partners`/`partner` queries, a target-filtered `partnerActivity` query, and the partner +
  partner-contact mutations (incl. archive/restore/set-primary).
- 11 **workspace-scoped** permission keys (a new `partners` catalog category; **not** event-scoped)
  and 7 partner/partner-contact activity types, recording **safe metadata only**.
- The partners dashboard surface under the existing workspace shell (members/roles list + detail
  drawer pattern), replacing the `$.tsx` splat placeholder for `partners`.

All authorization is `requireWorkspacePermission(ctx, workspaceId, key)` — **never**
`requireEventPermission`. Orders, the portal, recipient snapshots, and portal tokens are explicitly
out of scope (owned by `0032`/`0033`).

## Task Order

| # | Task file | Purpose | Dependencies |
|---|-----------|---------|--------------|
| 01 | [01-implementation-readiness-and-scope-decisions.md](01-implementation-readiness-and-scope-decisions.md) | Decision gate: open questions + recommended defaults (seeded roles, search scope, `partnerActivity`, contacts archived visibility, primary archive/restore, archived-parent enforcement, static access-limited, type filter, 10 types, list counts); scope exclusions; spec inaccuracies to flag. No code/spec/doc edits | — |
| 02 | [02-validation-and-enums.md](02-validation-and-enums.md) | 3 enums (`partner_type`×10, `partner_status`, `partner_contact_status`) + 4 Zod input schemas + normalization helpers | 01 |
| 03 | [03-schema-and-repositories.md](03-schema-and-repositories.md) | 2 Drizzle tables + partial-unique one-primary index + generated migration + 2 repo factories + `clearPrimaryForPartner`; `workspace_id` derived from partner (03a tables+migration / 03b repos) | 02 |
| 04 | [04-permissions-and-activity.md](04-permissions-and-activity.md) | 11 `partner.*` catalog keys (new `partners` category, catalog-only) + Owner/Admin-only seeding + 7 activity types + domain activity wrappers (safe metadata only) | 02 |
| 05 | [05-graphql-sdl-and-codegen.md](05-graphql-sdl-and-codegen.md) | Partner SDL (`Partner`, `PartnerContact`, 3 enums, `PartnersFilter`+`type`, `partners`/`partner`/`partnerActivity` queries, 9 mutations) + codegen; inputs reject order/portal/token fields | 02, 03 |
| 06 | [06-dataloaders-field-resolvers-and-queries.md](06-dataloaders-field-resolvers-and-queries.md) | `Partner.contacts` DataLoader (all non-deleted incl. archived, gated `partner.contacts.view`) + `partners`/`partner` queries + `partnerActivity` (`listTargetFeed`) + per-field read permissions | 03, 05 |
| 07 | [07-partner-mutations.md](07-partner-mutations.md) | create/update/archive/restore partner + `assertPartnerEditable` (reject writes on archived) | 03, 04, 05 |
| 08 | [08-partner-contact-mutations.md](08-partner-contact-mutations.md) | create/update/archive/restore/set-primary contact; single-primary transaction; archive-primary→`is_primary=false`; archived-parent rejection | 03, 04, 05 |
| 09 | [09-dashboard-gql-and-hooks.md](09-dashboard-gql-and-hooks.md) | gql.tada documents + module `api/` hooks + `partner.*` permission affordance helpers | 05 (+06/07/08) |
| 10 | [10-partner-surface-shell-list-and-states.md](10-partner-surface-shell-list-and-states.md) | Route shell + `WorkspaceDetailLayout` list + search/type/status tabs (client-derived counts) + empty/loading/error/**static access-limited** states; nav stays visible | 09 |
| 11 | [11-create-and-edit-partner-forms.md](11-create-and-edit-partner-forms.md) | Create/edit partner drawer form; **Type picker renders all 10**; archived read-only | 09, 10 |
| 12 | [12-detail-drawer-details-and-activity-tabs.md](12-detail-drawer-details-and-activity-tabs.md) | Detail drawer + Details tab + **Activity tab (`partnerActivity`)** + archive/restore confirmations + archived banner | 09, 10, 11 |
| 13 | [13-contacts-tab-and-contact-management.md](13-contacts-tab-and-contact-management.md) | Contacts tab (active/archived sections) + contact create/edit/archive/restore + set-primary nested drawer | 09, 12 |
| 14 | [14-permission-archived-mobile-and-accessibility.md](14-permission-archived-mobile-and-accessibility.md) | Permission-aware/read-only/archived states + mobile list/detail swap + drawer focus management + a11y | 10, 11, 12, 13 |
| 15 | [15-tests-and-manual-qa.md](15-tests-and-manual-qa.md) | Backend unit + integration, dashboard logic, activity-label + PII-redaction tests, manual/design QA | 06, 07, 08, 10–14 |
| 16 | [16-verification-and-cleanup.md](16-verification-and-cleanup.md) | Final gate sweep | 01–15 |

## Dependency Graph

```
01 readiness + decision gate
   └── 02 validation + enums
         ├── 03 schema + repositories
         │     ├── 05 SDL + codegen
         │     │     ├── 06 dataloaders + field resolvers + queries (+ partnerActivity)
         │     │     ├── 07 partner CRUD/archive/restore mutations
         │     │     ├── 08 contact CRUD/archive/restore/set-primary mutations
         │     │     └── 09 dashboard gql + hooks
         │     │           ├── 10 surface shell + list + states
         │     │           │     └── 11 create/edit partner forms
         │     │           │           └── 12 detail drawer + Details/Activity tabs   (← 09,10,11)
         │     │           │                 └── 13 Contacts tab + contact management  (← 09,12)
         │     │           └── 14 permission/archived/mobile/a11y                      (← 10,11,12,13)
         │     └── (06/07/08 also depend on 03)
         └── 04 permissions + activity   (→ 07, 08, 09)
   15 tests + manual QA   (← 06,07,08,10–14)
   16 verification + cleanup   (← 01–15)
```

## Suggested Implementation Sequence

1. **01** first (decisions only; no code). It resolves the seeded-role breadth, search scope,
   `partnerActivity`, contacts archived-visibility, primary archive/restore, archived-parent
   enforcement, and access-limited decisions the later tasks depend on.
2. **02 + 03 + 04** as the backend foundation. Land **03 as two PRs** — `03a` (tables + migration +
   re-exports), then `03b` (repos + `clearPrimaryForPartner`).
3. **05** (SDL + codegen), then **06/07/08** (read API incl. `partnerActivity`, then the two
   mutation tasks) once `04` permission keys and activity types exist.
4. **09** (gql documents + hooks), then **10 → 11 → 12 → 13** for the surface, with **14**
   (permission/archived/mobile/a11y) landing across them.
5. **15** (tests + manual/design QA), then **16** (final verification).

Total: 16 tasks. PR cadence: ~6–8 PRs.

## Cross-Spec Dependencies

- **Existing workspace dashboard shell (0006/0007 members & roles):** provides the workspace route
  context, `useActiveWorkspace()`, `WorkspaceDetailLayout` + `WorkspacePane*` +
  `WorkspaceListSearchAndTabs` + `DrawerTabLink` + `DataTable`, and the members/roles list + detail
  patterns this surface mirrors. The `partners` sidebar nav entry and `WorkspaceSection` type
  already exist; the new route replaces the `$.tsx` splat placeholder.
- **0029 (Attendees):** sets the precedent for a target-filtered activity query
  (`attendeeActivity` + repo `listTargetFeed`) reused here as `partnerActivity`. Independent of
  0030; ships in parallel.
- **0031 (Templates):** independent; ships in parallel.
- **0032 (Partner orders):** later **reads** partners + contacts and introduces the Order Contact
  Record snapshots (`recipient_name`/`recipient_email`/`invite_sent_at`) and the order portal
  token. **Not** added here. 0030 must not reference orders.
- **0033 (External order portal):** later introduces the partner-contact actor type and portal
  access. **Not** added here; the activity actor enum stays `["user","system"]`.

## Design Asset Map

All partner design assets live under `docs/designs/partners/`; HTML assets are reference frames and
PNG assets are the QA comparison targets.

| Asset(s) | Covered by task(s) | Notes |
|---|---|---|
| `partners-list`, `partners-list.png` | 10, 15 | Desktop list, density, toolbar, row states. |
| `no-partners.html`, `no-partners.png` | 10, 15 | Empty state. |
| `filtered-empty.html`, `filtered-empty.png` | 10, 15 | Filtered-empty state. |
| `loading.html`, `loading.png` | 10, 15 | Loading/skeleton state. |
| `access-limited.html`, `access-limited.png` | 10, 14, 15 | Static access-limited state naming `partner.view`; no request-access flow. |
| `interaction-states.html`, `interaction-states.png` | 10, 14, 15 | Hover/focus/disabled/error states across the surface. |
| `component-gallery.html`, `component-gallery.png` | 10, 14, 15 | Badge, row, button, state, and color reference. |
| `create-partner.html`, `create-partner.png` | 11, 15 | Drawer create form; type picker is illustrative and must render all 10 values. |
| `partners-create`, `partners-create.png` | 11, 15 | Full create-partner surface reference; keep aligned with the drawer form requirements. |
| `partners-edit`, `partners-edit.html` | 11, 15 | Edit partner state; note the extensionless `partners-edit` file is a PNG. |
| `partners-detail`, `partners-detail.png` | 12, 15 | Detail drawer header and Details tab. |
| `partners-activity`, `partners-activity.png` | 12, 15 | Activity tab driven by `partnerActivity`. |
| `partners-restore.html`, `partners-restore.png` | 12, 14, 15 | Archived/read-only restore state. |
| `partners-contacts`, `partners-contacts.png` | 13, 15 | Contacts tab, active/archived sections, primary state. |
| `add-contact.html`, `add-contact.png` | 13, 15 | Add contact drawer. |
| `edit-contact.html`, `edit-contact.png` | 13, 15 | Edit contact drawer. |

## Out of Scope

- Orders, order recipient snapshots, the order portal, and portal tokens (`0032`/`0033`).
- Partner user accounts / login; partner-contact actor type (`0033`).
- Configurable partner types; partner tags (future).
- Hard delete as a product action (`partner.delete`, `partner.contacts.delete`) — administrative
  cleanup only; not added as MVP permissions.
- Event-scoped permissions, `requireEventPermission`, event-membership checks.
- File upload/handling; token/code handling.
- Plan-limit enforcement (partners are not a metered resource).
- An interactive "Request access" workflow (the access-limited design's button is a deferred
  product decision; 0030 renders static guidance only).
- Contact name/email search (domain doc lists it; deferred — MVP search is partner name + email
  domain).

## Open Questions

Carried from the spec; recorded in Task 01 as a decision gate with recommended defaults. All are
**non-blocking** for non-dependent tasks (spec defaults apply), but several gate specific tasks.

| Open question / decision | Blocks? | Task(s) | Recommended default |
|---|---|---|---|
| Single-primary: must a partner with contacts always have a primary? | No | 08, 13 | At most one active primary; **zero allowed**. Archiving the primary sets `is_primary=false`; restore does not auto-restore primary |
| Seeded role breadth (non-Owner/Admin) | Gate 04 | 04 | **Owner + Admin only** (they receive partner keys automatically). No partner keys for Event Creator/Guestlist Manager/Check-in Staff/Viewer unless explicitly approved |
| `partner.contacts.restore` key | No | 04 | Include it (`restorePartnerContact` is in scope); domain-doc sync is a separate human step |
| Type filter | Resolved | 05, 06, 10 | **Add `type: PartnerType` to `PartnersFilter`, filter server-side** (user-approved) |
| `Partner.contacts` archived visibility | Gate 06/13 | 06, 13 | Field returns all non-deleted (active + archived), ordered primary→active→archived; gated `partner.contacts.view`; UI groups active/archived |
| Activity tab data source | Gate 05/06/12 | 05, 06, 09, 12 | Add **`partnerActivity(partnerId, …)`** (mirrors 0029 `attendeeActivity`); gated `partner.view` + `partner.activity.view` |
| Search scope | Gate 06/10 | 06, 10 | **Partner name + email domain only**; contact search deferred |
| Archived-parent writes | Gate 07/08 | 07, 08, 15 | Backend rejects all writes on an archived partner except `restorePartner` (`assertPartnerEditable`) |
| Access-limited "Request access" | No | 10, 14 | **Static guidance only**; no `requestAccess` flow invented |
| Type picker values | No | 02, 11 | All **10** enum values (design mockup is illustrative) |
| List-tab counts | No | 10 | Fetch `includeArchived:true` + search/type; derive Active/Archived/All counts + filter client-side |

## Final validation commands

Run the relevant focused commands during implementation:

```bash
pnpm db:generate
pnpm db:check
pnpm codegen
pnpm codegen:check
pnpm typecheck
pnpm test
pnpm test:integration
pnpm lint
pnpm ai:check
pnpm verify
```

## Completion Checklist

- [ ] Task 01 decisions recorded and confirmed with a human; seeded-role, search-scope,
      `partnerActivity`, contacts-archived-visibility, primary archive/restore, archived-parent, and
      access-limited decisions locked.
- [ ] Three enums (`partner_type`×10, `partner_status`, `partner_contact_status`) + the two tables
      exist via a generated migration; re-exported from `packages/database/src/{enums,schema}/index.ts`.
- [ ] Repository factories with `listByWorkspace`/`listByPartnerIds` batch helpers and
      `clearPrimaryForPartner`; partial unique index enforces one active non-deleted primary per
      partner; `workspace_id` derived from the loaded partner (never caller input).
- [ ] Zod input schemas with normalization (name/website/email-domain/phone) and unit tests.
- [ ] 11 `partner.*` keys in the catalog under a new `partners` category, **not** in
      `OPERATIONAL_EVENT_PERMISSION_KEYS`/`EVENT_ROLE_PERMISSION_KEYS`; **seeded to Owner + Admin
      only**; a negative test asserts no `partner.*` key is event-eligible.
- [ ] 7 activity types in `activityTypeValues`; domain wrappers record **only safe metadata** (free
      text/PII as `{changed:true}`, never raw values); actor enum unchanged.
- [ ] Partner SDL + `PartnersFilter.type` + `partnerActivity` query implemented; inputs reject
      order/portal/token fields; `pnpm codegen`/`codegen:check` clean.
- [ ] `partners`/`partner` queries (default hide archived/deleted; `type`/`status`/`search`),
      `partner(id)` resolvable when archived, `Partner.contacts` (all non-deleted incl. archived,
      gated `partner.contacts.view`), and `partnerActivity` (gated `partner.view` +
      `partner.activity.view`) via a `listTargetFeed` repo helper.
- [ ] Partner + contact mutations with `assertPartnerEditable` archived-parent rejection,
      single-primary transaction, archive-primary→`is_primary=false`, and ownership chain
      (contact → partner → workspace).
- [ ] Dashboard gql documents + hooks; list + detail surface mirrors members/roles; create/edit
      partner forms (all 10 types); Details/Contacts/Activity tabs; contact management + set-primary.
- [ ] Permission-aware / archived-read-only / **static access-limited** / mobile / a11y behavior;
      Partners nav stays visible without `partner.view`.
- [ ] Backend unit + integration tests, dashboard logic tests (incl. activity-label mapping and
      no-raw-PII-in-metadata assertions), and the manual / design-QA + Storybook checklist cover
      every behavior in the spec Test Plan.
- [ ] Generated artifacts and migrations are produced by repo commands, not hand-edited.
- [ ] `pnpm codegen`/`codegen:check`, `pnpm db:check`, `pnpm typecheck`, `pnpm test`,
      `pnpm test:integration`, `pnpm lint`, `pnpm ai:check`, and `pnpm verify` pass (or environment
      blockers are documented with exact output).
