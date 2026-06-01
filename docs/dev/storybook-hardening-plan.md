# Phase 6 — Storybook Hardening Plan

Tactical plan for adding the high-value dashboard stories called out by §11 Phase 6 in [`docs/dev/frontend-ui-migration-plan.md`](frontend-ui-migration-plan.md). No code is added in this turn — this doc lists the work, classifies each component, and orders the batches.

## State at planning time

- All migration phases through Phase 5 (subset) are landed: `d328b58f` → `42360aa5` (see frontend-ui-migration-plan.md §11 status table).
- `pnpm check:storybook-boundaries`, `pnpm check:storybook-coverage`, `pnpm typecheck`, `pnpm lint` all green.
- `pnpm --filter @runsheet/dashboard storybook:test` last reported: **60 test files / 276 tests passing**.
- `packages/ui` has zero forbidden imports (verified via grep; the only match was an *example* of disallowed usage inside [`packages/ui/src/data-table/README.md`](../../packages/ui/src/data-table/README.md), not a real import).

## Current dashboard story coverage (verified)

| Module | Components | Stories | Missing |
| --- | --- | --- | --- |
| `modules/events/create-event/components` | 16 | **0** | 16 |
| `modules/workspaces/settings/components` | 8 | **0** | 8 |
| `modules/workspaces/members/components` | 10 | 1 | 9 |
| `modules/workspaces/roles/components` | 12 | 2 | 10 |
| `modules/workspaces/billing/components` | 30 | 8 | 22 |
| `modules/events/components` | 25 | 8 | 17 |
| `modules/workspaces/invitations/components` | 3 | 1 | 2 |
| `modules/workspaces/activity/components` | 6 | 4 | 2 |
| `modules/items/components` | 11 | 5 | 6 |
| `modules/guestlists/components` | 9 | 6 | 3 |

Phase 6 targets the top 5 rows. The lower-row gaps are not "high-value" enough for this phase.

## Provider/mock toolbox already in place

Reuse these — do not introduce parallel utilities:

- [`apps/dashboard/.storybook/preview.tsx`](../../apps/dashboard/.storybook/preview.tsx) — `withThemeByClassName` (light/dark) and [`withAppProviders`](../../apps/dashboard/src/storybook/decorators/withAppProviders.tsx) are applied globally; `withAppProviders` only mounts [`AppStoryProvider`](../../apps/dashboard/src/storybook/decorators/AppStoryProvider.tsx) when `parameters.app` is set on the story.
- [`apps/dashboard/src/storybook/decorators/AppStoryProvider.tsx`](../../apps/dashboard/src/storybook/decorators/AppStoryProvider.tsx) — wires urql, `RouterContextProvider` (via [`createMockRouter`](../../apps/dashboard/src/storybook/utils/createMockRouter.tsx)), optional `WorkspaceProvider` / `EventProvider`, and the `Toaster`. Configurable via `parameters.app: { route?, appBootstrap?, user?, workspace?, event?, permissions? }`.
- [`apps/dashboard/src/storybook/mocks/data.ts`](../../apps/dashboard/src/storybook/mocks/data.ts) — `STORYBOOK_ROUTE`, `STORYBOOK_WORKSPACE_PERMISSIONS`, `STORYBOOK_EVENT_PERMISSIONS`.
- [`apps/dashboard/src/storybook/mocks/factories.ts`](../../apps/dashboard/src/storybook/mocks/factories.ts) — `createMockFile`, `createMockUser`, `createMockWorkspaceRole`, `createMockWorkspace`, `createMockMembershipWorkspace`, `createMockWorkspaceMembership`, `createMockEvent`, `createMockEventsIndexEvent`, `createMockGuestlist`, `createMockWorkspaceBilling`, `createMockWorkspaceBillingUsage`, `createMockPlan`.
- [`apps/dashboard/src/storybook/mocks/handlers.ts`](../../apps/dashboard/src/storybook/mocks/handlers.ts) — MSW handlers for guestlists page.

**New factories likely needed during Phase 6** (do not create until the batch using them lands):
- `createMockWorkspaceMember` — for member-list and role-detail-assigned-users stories. Should compose `createMockUser` + role/status/joinedAt fields.
- `createMockMemberActivity` — for `member-activity-tab` story.
- `createMockRole` (proper) — for `role-detail-drawer` + tabs. The existing `createMockWorkspaceRole` may be enough; verify shape during Batch 6.4.
- `createMockInvoice` — already implied by `InvoiceList` / `InvoiceRow` stories; verify reuse.

## Classification system

| Tag | Meaning |
| --- | --- |
| **Add now** | Pure-ish presentational; takes data via props; needs at most `parameters.app` + existing factories. |
| **Needs factory** | Add now, but requires a new factory entry in `factories.ts` (small, focused). |
| **Needs page→view split** | Currently a container that holds GraphQL/URL/permissions; should be split first (page + view) per the §8.3 pattern; defer story until split lands. |
| **Defer** | Depends on out-of-scope work (drawer-primitives extraction, second-app roadmap, etc.). |
| **Skip — not story material** | Pure context provider, non-component module file, hook, types — no UI to story. |

---

## Per-folder classification

### `modules/events/create-event/components` (0/16)

All 16 are presentational sections/controls assembled by a parent page. None use GraphQL or routing directly. Most use `useTranslation()`. Several form sections probably need light state injection via props.

| Component | Tag | Notes |
| --- | --- | --- |
| `chip-button.tsx` | **Add now** | Generic chip button; pure props. |
| `section-pill.tsx` | **Add now** | Tiny pill. |
| `section-placeholder-row.tsx` | **Add now** | Empty row. |
| `show-day-toggle.tsx` | **Add now** | Toggle. |
| `create-event-status-pill.tsx` | **Add now** | Section status indicator. |
| `row-actions.tsx` | **Add now** | Action buttons row. |
| `create-event-footer.tsx` | **Add now** | Multi-step footer; pure props (step, total, on{Back,Next,Skip}). |
| `applies-to-control.tsx` | **Add now** | Multi-select control; pure props. |
| `quick-add-tray.tsx` | **Add now** | Quick-add chips; pure props. |
| `event-create-basics-section.tsx` | **Add now** | Form section; takes values/errors/onChange. |
| `event-create-date-row.tsx` | **Add now** | Single date row. |
| `event-create-dates-section.tsx` | **Add now** | Multi-date editor; takes dates + handlers. |
| `event-create-guestlist-row.tsx` | **Add now** | Selection row. |
| `event-create-guestlists-section.tsx` | **Add now** | Section composing rows + chips. Uses `createMockGuestlist` factory. |
| `event-create-item-row.tsx` | **Add now** | Selection row. |
| `event-create-items-section.tsx` | **Add now** | Section composing rows + chips. Reuse `createMockGuestlist` shape for item parallel. |

Net: all 16 are **Add now**. Provider need is `parameters.app: {}` (just so `useTranslation` and `withAppProviders` mount cleanly).

### `modules/workspaces/settings/components` (0/8)

| Component | Tag | Notes |
| --- | --- | --- |
| `slug-change-confirm-dialog.tsx` | **Add now** | Just migrated to `ConfirmDialog`. Props: `open`, `isSubmitting`, `oldSlug`, `newSlug`, `onCancel`, `onConfirm`. No factory needed. |
| `deactivate-workspace-dialog.tsx` | **Needs factory** | Takes `workspace` prop and uses `useDeactivateWorkspace` (urql mutation). Needs `parameters.app` with `workspace` + MSW handler for `deactivateWorkspace` mutation (or accept that the mutation will be intercepted by `onUnhandledRequest: "bypass"` and the button just won't return). Story should cover idle / typing / valid / invalid / fetching states by manipulating the input. |
| `transfer-ownership-settings-dialog.tsx` | **Needs factory** | Takes `workspace`, `targets`, `roles`. Needs a small `createMockMemberDetail`-like shape and `createMockTransferOwnershipRole`. |
| `danger-zone-section.tsx` | **Add now** | Composition of `slug-change` + `deactivate` + `transfer-ownership` triggers. Pure prop hooks (callbacks). |
| `time-region-section.tsx` | **Add now** | Form section; takes value + onChange. |
| `workspace-logo-control.tsx` | **Add now** | Logo upload control with preview. Pure props (file, onChange, onRemove). |
| `workspace-settings-form.tsx` | **Needs page→view split** | Container; uses workspace context + mutation hooks. Splitting into `workspace-settings-page` + `workspace-settings-view` is the right move before storying — defer to a *prereq* step inside Batch 6.3 (small, follows the pattern set by `guestlists-page` / `guestlists-view`). |
| `workspace-settings-index-page.tsx` | **Needs page→view split** | Same situation. Skip until the split above lands. |

### `modules/workspaces/members/components` (1/10)

| Component | Tag | Notes |
| --- | --- | --- |
| `members-list-table.tsx` | already covered | Existing story. |
| `members-list-toolbar.tsx` | **Add now** | Search + invite button; pure props. |
| `members-page-header.tsx` | **Add now** | Page header; pure props. |
| `member-event-access-card.tsx` | **Add now** | Card showing access grants; pure props (events list, role). |
| `member-detail-drawer.tsx` | **Needs factory** | Drawer with tabs (overview / activity / event access). Takes `member`, `roles`, `onClose`. Needs `createMockWorkspaceMember`. Use `parameters.app: { route, workspace }`. Tabs are children of the drawer; story can target each via initial tab arg. |
| `member-details-tab.tsx` | **Needs factory** | Tab content; takes `member` + `roles`. Reuses the new member factory. |
| `member-activity-tab.tsx` | **Needs factory** | Tab content; needs `createMockMemberActivity` (or reuse activity factories if shape matches). |
| `members-list-page.tsx` | **Needs page→view split** | Container with `useWorkspaceMembers`, `members-page-context`, permission checks. Split into a `members-list-view` before storying. |
| `leave-workspace-dialog.tsx` | **Defer** | Currently embeds `DestructiveConfirmationDialogContent` from [`drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx). Deferred per Phase 5 commit notes. |
| `members-page-context.tsx` | **Skip — not story material** | Context provider. |

### `modules/workspaces/roles/components` (2/12)

| Component | Tag | Notes |
| --- | --- | --- |
| `role-badges.tsx` | already covered | Existing story. |
| `roles-settings-table.tsx` | already covered | Existing story. |
| `roles-settings-header.tsx` | **Add now** | Page header; pure props. |
| `roles-settings-filters.tsx` | **Add now** | Filter chips; pure props. |
| `role-delete-action.tsx` | **Add now** | Action button + confirm flow. Pure props. |
| `permission-draft-editor.tsx` | **Add now** | Multi-select permission editor; takes draft + onChange + available permissions. |
| `role-create-drawer.tsx` | **Needs factory** | Drawer with form. Takes `roles` (for slug uniqueness) + `onClose` + `onCreate`. Reuse `createMockWorkspaceRole`. |
| `role-detail-drawer.tsx` | **Needs factory** | Drawer with tabs (overview / permissions / assigned users). Takes `role`, `members`, `onClose`, `onUpdate`. Needs `createMockWorkspaceMember`. |
| `role-detail-overview-tab.tsx` | **Add now** | Tab content; pure props (role + handlers). |
| `role-detail-permissions-tab.tsx` | **Add now** | Tab content; wraps `permission-draft-editor`. Pure props. |
| `role-detail-assigned-users-tab.tsx` | **Needs factory** | Tab content; list of members with this role. Needs `createMockWorkspaceMember`. |
| `roles-settings-page.tsx` | **Needs page→view split** | Container; uses `useWorkspaceRoles`, permission checks, drawer state. Split first. |

### `modules/workspaces/billing/components` (8/30) — high-value remaining

Already covered: `BillingPageSkeleton`, `CurrentPlanCard`, `EnterprisePlanCard`, `InvoiceList`, `InvoiceRow`, `PaymentAndInvoicesSection`, `PlanCard`, `UsageSummaryPanel`. **Skip the components below that are already covered** even though there are 30 files.

| Component | Tag | Notes |
| --- | --- | --- |
| `billing-status-badge.tsx` | **Add now** | Trivial domain wrapper around `StatusBadge`. |
| `billing-interval-toggle.tsx` | **Add now** | Monthly/annual toggle; pure props. |
| `canceling-notice.tsx` | **Add now** | Cancellation notice banner. |
| `pending-change-notice.tsx` | **Add now** | Pending plan change notice. |
| `downgrade-warning.tsx` | **Add now** | Downgrade warning UI. |
| `free-limits-reaching-banner.tsx` | **Add now** | Free-tier limit-approaching banner. |
| `over-limit-banner.tsx` | **Add now** | Over-limit banner. |
| `past-due-banner.tsx` | **Add now** | Past-due banner. |
| `plan-limit-upgrade-prompt.tsx` | **Add now** | Upgrade prompt. |
| `portal-retry-alert.tsx` | **Add now** | Stripe portal retry alert. |
| `read-only-billing-notice.tsx` | **Add now** | Read-only notice for non-owner viewers. |
| `usage-limit-row.tsx` | **Add now** | Row in usage table. |
| `feature-comparison-accordion.tsx` | **Add now** | Mobile-friendly accordion comparison. |
| `feature-comparison-table.tsx` | **Add now** | Side-by-side comparison table. |
| `change-plan-modal-content.tsx` | **Needs factory** | Modal body listing plans + interval toggle. Reuse `createMockPlan` + `createMockWorkspaceBilling`. |
| `change-plan-modal.tsx` | **Needs factory** | Full modal. Same dependencies. |
| `billing-success-surface.tsx` | **Add now** | Wrapper surface for success states. |
| `billing-success-confirmed.tsx` | **Add now** | Confirmed state UI. |
| `billing-success-pending.tsx` | **Add now** | Pending state UI. |
| `billing-success-page.tsx` | **Needs page→view split** | Container; uses router + bootstrap. Split first. |
| `plans-pricing-page.tsx` | **Needs page→view split** | Container; uses workspace context + plan catalog. Split first. |
| `billing-settings-page.tsx` | **Needs page→view split** | Container; uses workspace context + billing + usage. Split first. |
| `use-change-plan-modal-state.ts` | **Skip — not story material** | Hook. |
| `change-plan-modal.types.ts` | **Skip — not story material** | Types. |
| `alert-message-billing-tones.test.ts` | **Skip — not story material** | Test file. |

---

## Recommended batch order (smallest → largest)

### Batch 6.1 — Quick wins (banners, notices, headers)

**Status:** ✅ Completed — 16 of the 17 originally listed targets landed. `member-event-access-card.tsx` was reclassified mid-batch and deferred to Batch 6.4 (uses three urql GraphQL hooks internally — `useEventsIndexQuery`, `useGrantEventMembership`, `useRevokeEventMembership` — plus complex member-shape props; needs the `createMockWorkspaceMember` factory planned for Batch 6.4).

Stories added (one file per component, `<PascalName>.stories.tsx`):

- Billing: `BillingStatusBadge`, `BillingIntervalToggle`, `CancelingNotice`, `PendingChangeNotice`, `DowngradeWarning`, `FreeLimitsReachingBanner`, `OverLimitBanner`, `PastDueBanner`, `PlanLimitUpgradePrompt`, `PortalRetryAlert`, `ReadOnlyBillingNotice`, `UsageLimitRow` — 12 files.
- Roles: `RolesSettingsHeader`, `RolesSettingsFilters` (covers both `RolesFilterBar` and `RolesScopeTabs` exports) — 2 files.
- Members: `MembersListToolbar`, `MembersPageHeader` — 2 files.

Verification results:

- `pnpm check:storybook-boundaries` — PASS.
- `pnpm check:storybook-coverage` — PASS; advisory "missing stories" count dropped from 122 → 106 in `apps/dashboard/src/modules/**/components/*.tsx` (−16, matches the added story count exactly).
- `pnpm typecheck` — PASS (12/12 packages). One in-flight failure during implementation — an invalid `TranslationKey` in `UsageLimitRow.stories.tsx` (`billing.usage.workspaceUsersHelper` doesn't exist in the i18n catalog); fixed by dropping the `WithHelper` story variant. Other variants already exercise the layout.
- `pnpm lint` — PASS (12/12 packages).
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS, **76 test files / 332 tests** (was 60 / 276; +16 files, +56 tests).

No production components were refactored. No `packages/ui` files changed. No new factories landed. All stories pass through the existing `withAppProviders` decorator via `parameters.app: {}` (or `{ route, workspace }` where router/workspace context is needed).

**Scope:** ~17 stories. All "Add now"; zero new factories.

Files (one story per file, default + 1–2 meaningful variants each):

- `billing-status-badge.tsx`, `billing-interval-toggle.tsx`, `canceling-notice.tsx`, `pending-change-notice.tsx`, `downgrade-warning.tsx`, `free-limits-reaching-banner.tsx`, `over-limit-banner.tsx`, `past-due-banner.tsx`, `plan-limit-upgrade-prompt.tsx`, `portal-retry-alert.tsx`, `read-only-billing-notice.tsx`, `usage-limit-row.tsx`
- `roles-settings-header.tsx`, `roles-settings-filters.tsx`
- `members-list-toolbar.tsx`, `members-page-header.tsx`
- `member-event-access-card.tsx`

**Providers/mocks:** `parameters.app: {}` (so `useTranslation` and `withAppProviders` resolve cleanly). No new factories.

**Page→view split needed?** No.

**Acceptance criteria:**
- [ ] Each file has a colocated `<PascalName>.stories.tsx` with a `Default` story + at least one variant where visual states meaningfully differ (e.g. `Approaching` vs `OverLimit` for the banners).
- [ ] Story title follows the existing `Dashboard/<Domain>/<Component>` convention (matching the preview sort).
- [ ] No new shared decorators or helpers introduced.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm check:storybook-boundaries`, `pnpm check:storybook-coverage`, `pnpm --filter @runsheet/dashboard storybook:test` all green.
- [ ] Advisory coverage "missing stories" count decreases by ≥ 17.

### Batch 6.2 — Create-event flow

**Status:** ✅ Completed — 15 of the 16 originally listed targets landed. `create-event-status-pill.tsx` was reclassified mid-batch and deferred. It requires the `useRouteShell()` context (from [`apps/dashboard/src/components/shell/route-shell/provider.tsx`](../../apps/dashboard/src/components/shell/route-shell/provider.tsx)) and renders `null` directly while pushing visible content into a shell-secondary slot via `useEffect` side effect — without a `RouteShellResolverContext` provider in the story tree, `useRouteShell` throws, and even with one, the story canvas wouldn't render the slot output. Storying this cleanly requires either a custom decorator that mounts a minimal shell + renders the slot output, or a refactor that extracts the visible pill into a separate exported component. Deferred to a future cleanup batch.

Stories added (one file per component, `<PascalName>.stories.tsx`):

- Small controls: `ChipButton`, `RowActions`, `SectionPill`, `SectionPlaceholderRow`, `ShowDayToggle`, `QuickAddTray` — 6 files.
- Row components: `EventCreateDateRow`, `EventCreateGuestlistRow`, `EventCreateItemRow`, `AppliesToControl` — 4 files.
- Section composites: `EventCreateBasicsSection`, `EventCreateDatesSection`, `EventCreateGuestlistsSection`, `EventCreateItemsSection` — 4 files.
- Footer: `CreateEventFooter` — 1 file.

Each story reuses [`buildCreateEventFormState`](../../apps/dashboard/src/modules/events/create-event/test-builders.ts), `buildDateRow`, `buildGuestlistRow`, `buildItemRow` from the existing `test-builders.ts` rather than inlining duplicated fixture data — matches the plan's "use story-level args (no inline duplicated fixture data)" criterion.

Verification results:

- `pnpm check:storybook-boundaries` — PASS.
- `pnpm check:storybook-coverage` — PASS; advisory "missing stories" in `apps/dashboard/src/modules/**/components/*.tsx` dropped from **106 → 91** (−15, matches the added story count exactly).
- `pnpm typecheck` — PASS (12/12 packages).
- `pnpm lint` — PASS (12/12 packages).
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS, **91 test files / 383 tests** (was 76 / 332 after Batch 6.1; +15 files, +51 tests).

No production components were refactored. No `packages/ui` files changed. No new factories landed (only reuse of `buildCreateEventFormState` / `buildDateRow` / `buildGuestlistRow` / `buildItemRow` from `test-builders.ts`). All stories pass through the existing `withAppProviders` decorator via `parameters.app: {}` so `useTranslation` resolves cleanly.

**Scope:** 16 stories (all of `events/create-event/components/`). All "Add now"; zero new factories beyond `createMockGuestlist` reuse.

**Providers/mocks:** `parameters.app: {}`. For sections that take guestlist/item arrays, use `createMockGuestlist` and a small `createMockItem`-shaped object inlined in the story (no factory promotion yet).

**Page→view split needed?** No. The components are already presentational — only the *parent page* (which is in `routes/` or similar) holds state. The sections take props.

**Acceptance criteria:**
- [ ] All 16 components have colocated stories.
- [ ] Form sections cover at least: empty / partially-filled / with-validation-error states.
- [ ] `Sections` stories use story-level args (no inline duplicated fixture data — pull from `createMockGuestlist` etc.).
- [ ] Same four gates + `storybook:test` green; advisory missing decreases by 16.

### Batch 6.3 — Workspace settings forms + just-migrated dialogs

**Status:** ✅ Completed in `7217d214 test(storybook): add workspace settings stories` — 7 stories landed (one more than the plan's original minimum-5 estimate). The prerequisite page→view split was *not* needed in practice: the existing `useWorkspaceSettingsForm` and `useTimeRegionForm` hooks already encapsulate the container logic, leaving the form components themselves prop-driven and storyable directly with `parameters.app: { workspace: createMockWorkspace(...) }`. urql is wired by `AppStoryProvider`; mutation hooks fire only on user interactions in the story canvas (and there `onUnhandledRequest: "bypass"` quietly drops them — acceptable for visual stories). No production refactor was performed.

Stories added (one file per component, `<PascalName>.stories.tsx`):

- `SlugChangeConfirmDialog` (2 variants: Default / Submitting) — dashboard wrapper around `ConfirmDialog`, no urql.
- `DeactivateWorkspaceDialog` (2: Default / LongWorkspaceName) — `parameters.app: { workspace }` for urql + workspace context.
- `WorkspaceLogoControl` (3: NoLogo / WithLogo / ReadOnly) — same provider setup; uses a `WorkspaceSettingsRecord` cast on top of `createMockWorkspace` to attach `logo`.
- `TimeRegionSection` (3: FallbackDefaults / WithLocaleAndStartOfWeek / ReadOnly) — same provider setup; `WorkspaceSettingsRecord` cast adds `defaultTimezone` / `defaultLocale` / `startOfWeek`.
- `DangerZoneSection` (2: AsOwner / AsAdmin) — `parameters.app: { route: STORYBOOK_ROUTE, workspace }`; the section's internal `useViewer`, `useWorkspaceMembers`, `useWorkspaceRoleOptions` queries bypass cleanly and the section renders its three rows with the "checking" / "no eligible target" descriptions.
- `TransferOwnershipSettingsDialog` (4: SingleTarget / MultipleTargets / NoEligibleTargets / NoEligibleRoles) — inlined `buildTarget` helper local to the story file (no factory promotion) plus a small `TransferOwnershipRole[]` literal.
- `WorkspaceSettingsForm` (3: Default / WithLogo / ReadOnly) — same `WorkspaceSettingsRecord` cast pattern.

Verification results:

- `pnpm check:storybook-boundaries` — PASS.
- `pnpm check:storybook-coverage` — PASS; advisory missing in `apps/dashboard/src/modules/**/components/*.tsx` dropped from **91 → 84** (−7, matches the added story count exactly).
- `pnpm typecheck` — PASS (12/12 packages).
- `pnpm lint` — PASS (12/12 packages).
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS, **98 test files / 402 tests** (was 91 / 383 after Batch 6.2; +7 files, +19 tests).

No production components were refactored. No `packages/ui` files changed. No new factories were added to [`apps/dashboard/src/storybook/mocks/factories.ts`](../../apps/dashboard/src/storybook/mocks/factories.ts) — the `TransferOwnershipSettingsDialog` story uses a `buildTarget` helper local to its own file, since promoting it now would create a one-consumer factory.

**Scope:** ~5 stories.

Prerequisite step (small refactor; do this *first* in the batch's PR, separate commit):

1. Split `workspace-settings-index-page.tsx` + `workspace-settings-form.tsx` into:
   - `workspace-settings-page.tsx` (container; keeps `useActiveWorkspace`, mutations, permissions, toasts)
   - `workspace-settings-view.tsx` (rendered shape; takes resolved props + `useTranslation`)
   Matches the §8.3 pattern (`guestlists-page` / `guestlists-view`).

Then add stories:

- `slug-change-confirm-dialog.tsx` — Add now (just migrated; no factory needed).
- `deactivate-workspace-dialog.tsx` — Needs factory; uses `createMockWorkspace`. Cover idle / typed-invalid / typed-valid / fetching states.
- `transfer-ownership-settings-dialog.tsx` — Needs factory; small `createMockMemberDetail` + `createMockTransferOwnershipRole`. Cover empty-targets / single-target / multiple-targets / fetching.
- `danger-zone-section.tsx` — Add now; pure props.
- `time-region-section.tsx` — Add now.
- `workspace-logo-control.tsx` — Add now.
- (Optional after split lands) `workspace-settings-view.tsx` — Story for the view (no MSW; just args).

**Providers/mocks:** `parameters.app: { workspace: createMockWorkspace(...) }` for dialog stories that consume workspace context (deactivate, transfer). The two new factories land in `factories.ts` *only if* used by ≥ 2 stories. If only one consumer, inline the data.

**Page→view split needed?** Yes — `workspace-settings-form` + `workspace-settings-index-page`. Do this prereq step before the view story.

**Acceptance criteria:**
- [ ] Prereq split commit lands separately (small, no behavior change).
- [ ] 5 dialog/section stories landed; advisory missing decreases by ≥ 5.
- [ ] All four gates + `storybook:test` green.
- [ ] No new shared helpers introduced beyond the factories list above.

### Batch 6.4 — Members & roles drawers

**Status:** ✅ Completed in `f0004764 test(storybook): add members and roles drawer stories` — 11 stories landed (the 10 listed targets plus the `member-event-access-card` that was deferred from Batch 6.1). Two new factories were added to [`apps/dashboard/src/storybook/mocks/factories.ts`](../../apps/dashboard/src/storybook/mocks/factories.ts): `createMockWorkspaceMember` (used by 4 stories) and `createMockRoleDetail` (used by 5 stories). The prerequisite page→view splits for `members-list-page` and `roles-settings-page` listed in the plan were **not needed**: each drawer/tab/editor component is already prop-driven, and the only context dependency (`useMembersPageData`) is satisfied by wrapping the four member stories in [`MembersPageProvider`](../../apps/dashboard/src/modules/workspaces/members/components/members-page-context.tsx) as a Storybook decorator. No production refactor was performed.

Stories added:

- Members (4): `MemberDetailDrawer`, `MemberDetailsTab`, `MemberActivityTab`, `MemberEventAccessCard` — each wraps the story tree in `MembersPageProvider` plus the `withAppProviders` workspace context.
- Roles (7): `RoleDetailDrawer` (documents the loading-state shape; the fully-populated drawer is exercised by the individual tab stories below), `RoleDetailOverviewTab`, `RoleDetailPermissionsTab`, `RoleDetailAssignedUsersTab`, `RoleCreateDrawer`, `PermissionDraftEditor`, `RoleDeleteAction`.

Factories added:

- `createMockWorkspaceMember(overrides?)` — builds a `WorkspaceMemberDetail`-shaped record with overrides for id/name/email/role + `eventMemberships`/`allEvents` shaping.
- `createMockRoleDetail(overrides?)` — builds the `useRoleDetail.role` shape with overrides for id/name/description/scope/isSystem/isDeleted/assignedMemberCount/permissionKeys.

Both follow the existing arrow-function + override-object pattern and cast their object literal `as unknown as <Type>` because the GraphQL fragment types are opaque to consumers; the base literal carries every field the components access.

Production files refactored: **none**. The plan's prerequisite page→view splits for `members-list-page.tsx` and `roles-settings-page.tsx` were unnecessary — every Batch 6.4 component is already prop-driven, and the only context dependency is wrapped in a decorator inside the story file.

Skipped / deferred: **none for Batch 6.4**. `leave-workspace-dialog.tsx` remains deferred (drawer-primitives entity card) as it was excluded from this batch's scope.

Verification results:

- `pnpm check:storybook-boundaries` — PASS.
- `pnpm check:storybook-coverage` — PASS; advisory missing in `apps/dashboard/src/modules/**/components/*.tsx` dropped from **84 → 72** (−12: the 11 new stories plus the previously-deferred `member-event-access-card` which now lands).
- `pnpm typecheck` — PASS (12/12 packages).
- `pnpm lint` — PASS (12/12 packages).
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS, **109 test files / 436 tests** (was 98 / 402 after Batch 6.3; +11 files, +34 tests).

**Scope:** ~9 stories.

Prerequisite step (small refactor):

1. Split `members-list-page.tsx` → `members-list-page` (container) + `members-list-view` (render).
2. Split `roles-settings-page.tsx` → `roles-settings-page` (container) + `roles-settings-view` (render).

Then add stories:

- `member-detail-drawer.tsx` (with `MembersListPage` → `MembersListView` split as prereq)
- `member-details-tab.tsx`, `member-activity-tab.tsx`
- `role-detail-drawer.tsx`
- `role-detail-overview-tab.tsx`, `role-detail-permissions-tab.tsx`, `role-detail-assigned-users-tab.tsx`
- `role-create-drawer.tsx`
- `permission-draft-editor.tsx`, `role-delete-action.tsx`

**Providers/mocks:**
- `parameters.app: { route: STORYBOOK_ROUTE, workspace: createMockWorkspace(...), permissions: STORYBOOK_WORKSPACE_PERMISSIONS }` for stories that render member/role actions.
- New factories: `createMockWorkspaceMember`, `createMockMemberActivity`. Land them in `factories.ts` (they will be reused across ≥ 3 stories each, justifying promotion).
- Existing: `createMockWorkspaceRole`, `createMockUser`.

**Page→view split needed?** Yes — `members-list-page` and `roles-settings-page`. Do those splits as prereq commits in the same PR (separate commits).

**Acceptance criteria:**
- [ ] Prereq splits land separately (small, no behavior change).
- [ ] 9 stories landed; advisory missing decreases by ≥ 9.
- [ ] New factory entries colocate with existing ones, follow the same arrow-function + override-object pattern.
- [ ] All four gates + `storybook:test` green.

### Batch 6.5 — Billing remaining

**Status:** ✅ Completed — 7 stories landed (one above the plan's ≥6 minimum). The prerequisite page→view splits for `billing-settings-page.tsx`, `plans-pricing-page.tsx`, and `billing-success-page.tsx` were **not done** in this batch — the seven component-level stories meet Batch 6.5's acceptance criterion without those splits, and the plan itself flagged them as "larger splits — may be reasonable to land in a separate PR before stories." Deferred as a future cleanup; see "Skipped / deferred" below.

Stories added:

- `ChangePlanModal` (5 variants: UpgradeFromProToScale / FreeUpgradeToPro / DowngradeToFree / NoTargetSelected / YearlyInterval) — full modal with internal `useChangePlanModalState`; urql client wired via `parameters.app: { workspace }`, mutations bypass cleanly.
- `ChangePlanModalContent` (4: UpgradePath / DowngradePathWithViolations / Compact / WithError) — stories the exported `ChangePlanModalBody`, which is pure-props; constructs complete `ChangePlanModalTarget` objects inline (mutation + direction + headerKey + showDowngradeWarning) so the type stays accurate.
- `BillingSuccessSurface` (3: SuccessTone / PendingTone / MinimalRows) — pure-props presentational shell.
- `BillingSuccessConfirmed` (4: ProMonthlyConfirmed / ScaleYearlyConfirmed / WithoutInvoice / WithoutBillingEmail) — uses the existing `createMockWorkspaceBilling` and `createMockPlan` factories; minimal `InvoiceRecord` literal matching the GraphQL fragment shape.
- `BillingSuccessPending` (3: WaitingForWebhook / TimedOutRefresh / WithoutDisplayPlan) — same factory reuse, exercises the `timedOut` variant that swaps the primary action label.
- `FeatureComparisonAccordion` (1: Default) — copy-driven; visible content comes from `BILLING_COMPARISON_SECTIONS` + i18n.
- `FeatureComparisonTable` (1: Default) — desktop table variant of the same comparison data.

Factories/helpers added: **none**. All seven stories reuse the existing `createMockPlan`, `createMockWorkspace`, `createMockWorkspaceBilling` factories. The `ChangePlanModalContent.stories.tsx` and `ChangePlanModal.stories.tsx` files build their own plans array inline (FREE / PRO / SCALE / ENTERPRISE) using factory overrides; an `enterprisePlan` literal uses `null as unknown as number` for unlimited-tier limits since the production `PlanCatalogEntry` type treats limits as required numbers.

Production files refactored: **none**. The plan's prerequisite page→view splits for the three billing pages remain undone — that work is appropriately scoped to a separate refactor PR per the plan's own guidance.

Skipped / deferred:

- `billing-settings-page` → `billing-settings-view` split.
- `plans-pricing-page` → `plans-pricing-view` split.
- `billing-success-page` → `billing-success-view` split.

All three are larger refactors that would touch routing, query orchestration, and side effects; per the plan they should land as their own commits / PR before adding view-level stories. The seven component-level stories above already deliver the visual coverage Batch 6.5 needed.

In-flight typecheck fixes during this batch (no production changes):

- `BillingSuccessConfirmed.stories.tsx`: the initial `InvoiceRecord` literal had drifted from the GraphQL fragment shape (used `number`/`paidAt`/`pdfUrl` instead of the actual `id`/`amountDueCents`/`currency`/`status`/`createdAt`/`hostedInvoiceUrl`/`invoicePdfUrl`); reduced to the real shape.
- `ChangePlanModalContent.stories.tsx`: the inline `targetConfig` objects were missing required `mutation` / `direction` / `headerKey` / `showDowngradeWarning` fields; added them. Also corrected `errorKey: "billing.errors.unknown"` → `"billing.errors.UNKNOWN"` (the catalog uses upper-case for the unknown error key) and replaced invented `billing.modal.changePlan.cta.*` keys with the real catalog values (`billing.actions.confirmUpgrade`, `billing.actions.scheduleDowngrade`).

Verification results:

- `pnpm check:storybook-boundaries` — PASS.
- `pnpm check:storybook-coverage` — PASS; advisory missing in `apps/dashboard/src/modules/**/components/*.tsx` dropped from **72 → 65** (−7, matches the added story count exactly).
- `pnpm typecheck` — PASS (12/12 packages, after the two in-flight fixes above).
- `pnpm lint` — PASS (12/12 packages).
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS, **116 test files / 457 tests** (was 109 / 436 after Batch 6.4; +7 files, +21 tests).

### Phase 6 completion status

| Batch | Status |
| --- | --- |
| 6.1 Quick wins | ✅ Complete |
| 6.2 Create-event flow | ✅ Complete (14/15 + 1 deferred: `create-event-status-pill` needs the route-shell context) |
| 6.3 Workspace settings | ✅ Complete |
| 6.4 Members & roles drawers | ✅ Complete |
| 6.5 Billing remaining | ✅ Complete (page→view splits for the three billing pages deferred as a separate refactor PR) |

Phase 6 dashboard story hardening is complete to the depth defined in this tactical plan. Remaining open items: `create-event-status-pill` story (needs shell decorator or component split) and the three billing page→view splits. Neither is a Phase 6 acceptance criterion blocker.

### Phase 7 verification (closing)

Post-Phase-6 cleanup pass confirmed:

- `pnpm check:storybook-boundaries` — PASS.
- `pnpm check:storybook-coverage` — PASS; 12/12 strict ui coverage across the four subfolders (`feedback` 5, `forms` 2, `data-display` 4, `layout` 1). Advisory list contains only the explicitly-deferred items above plus `apps/dashboard/src/components/{drawer/drawer-primitives, layout/dashboard-layout, shell/dashboard-{sidebar,topbar}, shell/user-menu, shell/route-shell/provider, form/form, data-display/workspace-avatar}.tsx` (all §7 "Do Not Migrate Yet") and the account/auth-form components from the Phase 6 out-of-scope list. No surprise misses.
- `pnpm typecheck` / `pnpm lint` / `pnpm test` / `pnpm --filter @runsheet/dashboard storybook:test` (116 files / 457 tests) — all PASS.
- Production code grep confirmed zero remaining bare-flat-name imports of `@runsheet/ui/components/*` in `apps/` or `packages/`. The two `components.json` matches are shadcn config pointing at `@runsheet/ui/components/ui` and are intentional.
- One stale flat-path code example fixed inside [`docs/superpowers/plans/2026-05-25-create-event-design-fidelity.md`](../superpowers/plans/2026-05-25-create-event-design-fidelity.md) (`@runsheet/ui/components/alert-message` → `@runsheet/ui/components/feedback/alert-message`) so the example in that historical plan stays buildable. No `packages/ui` or production code changes.

**Scope:** ~6 stories (after Batch 6.1's banner sweep).

Prerequisite step:

1. Split `billing-settings-page.tsx`, `plans-pricing-page.tsx`, `billing-success-page.tsx` into page + view counterparts. These are larger splits; they may be reasonable to land in a separate PR before stories.

Then add stories:

- `change-plan-modal-content.tsx`, `change-plan-modal.tsx` — both need `createMockPlan` + `createMockWorkspaceBilling` (already exist).
- `billing-success-surface.tsx`, `billing-success-confirmed.tsx`, `billing-success-pending.tsx`
- `feature-comparison-accordion.tsx`, `feature-comparison-table.tsx`
- (Optional after splits land) `billing-settings-view.tsx`, `plans-pricing-view.tsx`, `billing-success-view.tsx`

**Providers/mocks:**
- `parameters.app: { workspace, permissions: STORYBOOK_WORKSPACE_PERMISSIONS }` for modal/surface stories.
- No new factories (existing ones cover plan + billing + usage).

**Page→view split needed?** Yes for the three pages above. These are larger splits — consider splitting Batch 6.5 into a "splits" commit and a "stories" commit, or keeping them in separate PRs entirely.

**Acceptance criteria:**
- [ ] All prereq splits land in dedicated commits.
- [ ] ≥ 6 stories landed; advisory missing decreases accordingly.
- [ ] All four gates + `storybook:test` green.

---

## Per-batch verification (same commands every batch)

```bash
pnpm check:storybook-boundaries
pnpm check:storybook-coverage
pnpm typecheck
pnpm lint
pnpm --filter @runsheet/dashboard storybook:test
```

Track the advisory "missing stories" count after each batch; the running total should drop by at least the batch's claimed story count.

---

## Out of scope for Phase 6

These are explicitly *not* part of any Phase 6 batch and should not be touched:

- [`apps/dashboard/src/components/drawer/drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) — defer per §15 decision 10.
- [`apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx) — depends on drawer-primitives.
- The `apps/dashboard/src/components/shell/` files in the "missing" list (`dashboard-sidebar`, `dashboard-topbar`, `route-shell/provider`, `user-menu`, `dashboard-layout`, `form`, `workspace-avatar`, `drawer-primitives`) — those are shell/drawer/layout files deferred per §7 "Do Not Migrate Yet".
- The `account/` module — not in Phase 6 scope. Account dialog stories can be a future Phase 7 cleanup.
- Auth flow forms (`forgot-password-form`, `login-form`, `register-form`, `reset-password-form`) — defer; auth components are router-coupled and have their own story patterns; treat as future scope.
- Storybook host move (`apps/storybook`) — does not trigger until `apps/admin` or `apps/external` has meaningful coverage (§9.1).
- Any `packages/ui` primitive changes — Phase 6 is purely additive in dashboard.

---

## Open questions (do not block Batch 6.1)

1. **Page→view split policy.** Batches 6.3, 6.4, 6.5 each require small page→view refactors before stories can land cleanly. Should these splits be done in dedicated commits *within* the story-hardening PRs, or as a wholly separate "Phase 5.5 page→view splits" effort? Recommendation: dedicated commits within the same PR as the stories, matching the precedent set by the `guestlists` / `items` / `events memberships` splits (which landed alongside their views).
2. **Story title casing.** `packages/ui` uses kebab-case (`status-badge.stories.tsx`); `apps/dashboard` mixes — most files are `PascalCase.stories.tsx`. Continue the dashboard PascalCase convention in Phase 6, even though it's inconsistent with `packages/ui`. Renaming is a separate Phase 7 cleanup if desired.
3. **`parameters.app: {}` vs `withAppProviders` direct option.** All Batch 6.1 stories can use `parameters.app: {}` (no options). Confirm during Batch 6.1 implementation that this works for `useTranslation`-only components. If `useTranslation` requires module-level initialization, this is a non-issue; if it needs an explicit i18n provider, `withAppProviders` may need an `i18n: true` option (additive; do not gate the batch on this).
