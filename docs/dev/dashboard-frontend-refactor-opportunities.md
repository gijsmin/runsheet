# Dashboard Frontend Refactor Opportunities

A strategic refactor audit for `apps/dashboard` focused on **maintainability inside the dashboard**, not extraction to `packages/ui`. Where the previous audit ([`ui-extraction-opportunities.md`](ui-extraction-opportunities.md)) drew the line at "no ready primitives, the boundary holds," this audit picks up the remaining work: file size, container/view splits, drawer coupling, form/lib placement, and storyability.

Companion reading: [`frontend-ui-migration-plan.md`](frontend-ui-migration-plan.md), [`storybook-hardening-plan.md`](storybook-hardening-plan.md), [`ui-extraction-opportunities.md`](ui-extraction-opportunities.md), [`apps/dashboard/CLAUDE.md`](../../apps/dashboard/CLAUDE.md), [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md).

This is a planning document. **No code changes are proposed by writing it.**

---

## 1. Executive summary

### Why the previous packages/ui audit produced small changes

`packages/ui` is bounded by a strict rule: no GraphQL, no router, no i18n, no domain semantics, at least one second-consumer in view. After Phase 1–5 of the migration plan landed the primitives that pass those gates (`StatusBadge`, `AlertMessage`, `EmptyStateCard`, `ConfirmDialog`, `PendingState`, `ErrorState`, `SettingsPanel`), what is left in the dashboard is overwhelmingly **domain-coupled or app-shell-coupled** — pages, drawers, forms, lists. Those should not move. But that doesn't mean they should stay the way they are.

### The true next refactor layer

The dashboard has two distinct shapes of accumulated complexity:

1. **Junk-drawer files that grew beyond their original intent.** `drawer-primitives.tsx` (475 LOC) mixes generic surfaces, member-domain components, and pure date formatters. `custom-field-drawer.tsx` (779 LOC) carries 200 LOC of helpers and 4 sibling subcomponents inline. `event-membership-dialogs.tsx` (586 LOC) packs three independent dialogs in one file. These are not extraction candidates; they are **split-locally** candidates.

2. **Pages that mix container and rendering concerns.** The page→view pattern landed for `guestlists`, `items`, and `event-memberships`. It hasn't landed for `workspace-activity`, `billing-settings`, `plans-pricing`, `billing-success`, `members-list`, `roles-settings`, or `event-general-settings`. Each is a small, well-shaped refactor that immediately unblocks visual story coverage.

The shared theme: **the dashboard's testing surface is Storybook**, not Vitest component tests. Anything that resists being storied is a refactor candidate.

> **Implementation status (2026-05-26).** Two passes have landed: an initial small-cleanup pass (Batches A–D, see [§16](#16-implementation-status-post-audit)) and a follow-up containing four page→view splits plus the full drawer-primitives decomposition (Batches B1–B4 + C, see [§17](#17-extended-implementation-pass-post-audit)). `packages/ui` untouched. Remaining deferred work: `members-list-page` / `roles-settings-page` page→view splits, `event-general-settings-page` split, `custom-field-drawer` split, `role-detail-assigned-users` split, `time-region-section` split, `member-detail-drawer` prop-drive, `useSearchState`, `leave-workspace-dialog` migration, admin/external/auth-bundle work.

### Top 10 recommended refactors

Ranked by impact × confidence ÷ effort. All are dashboard-internal; none touches `packages/ui`.

1. ✓ **Move pure formatters out of `drawer-primitives.tsx` into `lib/`** — **Done.** Five formatters moved to `lib/format-date.ts`, `events/lib/format-event-display.ts`, `members/lib/format-invite.ts`, `roles/lib/role-display.ts`, each with focused tests. [§4.1, Batch B]
2. ✓ **Extract a shared `DrawerTabLink` for the 3 detail drawers** — **Done.** Shared component at `components/drawer/drawer-tab-link.tsx` with `variant="link" | "tab"` covers both ARIA + visual patterns. [§6.1, Batch A]
3. ✓ **Split `workspace-activity-page.tsx` into page + view** — **Done.** [§5, Batch B3]
4. ✓ **Split `billing-settings-page.tsx` + `plans-pricing-page.tsx` + `billing-success-page.tsx` into page + view** — **Done.** All three split with colocated view stories. [§5, Batches B1/B2/B4]
5. ✓ **Decompose `drawer-primitives.tsx` into 3-4 files** — **Done.** Split into `drawer-section.tsx` (generic surfaces), `member-drawer-header.tsx`, `member-drawer-status.tsx`, `member-drawer-role-card.tsx`. Original file kept as a compatibility re-export hub to avoid call-site churn. [§6.2, Batch C]
6. **Split `custom-field-drawer.tsx` (779 LOC)** — extract `OptionsEditor` + `OptionRow` to a sibling file; move the 11 pure helpers (`emptyFieldDraft`, `fieldToDraft`, `validateFieldDraft`, `mapFieldError`, `stringifyDefaultValue`, `optionsInput`, `nullableTrim`, `fieldTypeLabel`, `defaultValuePlaceholder`, `draftToCreateInput`, `draftToUpdateInput`) to `guestlists/lib/custom-field-form.ts` with unit tests. Drawer drops below 400 LOC. [§4.2]
7. ✓ **Split `event-membership-dialogs.tsx` (586 LOC) into 3 files** — **Done.** Now `add-event-member-dialog.tsx`, `change-event-role-dialog.tsx`, `revoke-event-access-dialog.tsx`; shared `RoleSelectField` lives in `event-membership-role-select-field.tsx`, `formatMemberOption` moved to `events/lib/event-membership-display.ts` with tests. [§4.3, Batch C]
8. **Finish the `members-list-page` and `roles-settings-page` page→view splits** — explicitly deferred by storybook-hardening §6.4. The route already passes `drawer` / `selectedRowId` as props; pulling the query + filter computation out into the page leaves a pure view that takes already-resolved rows. [§5]
9. **Standardize toolbar/filter state into a small `useListFiltersSearchSync` hook** — the four pages with URL-synced filters (`events-index-page`, `members-list-page`, `roles-settings-page`, `workspace-activity-page`) each implement their own filter→search→URL sync. The pattern is similar enough that a tiny dashboard-only hook in `lib/` would cut ~60 LOC across four files without forcing a generic abstraction. [§8.3]
10. **Split `event-general-settings-page.tsx` (416 LOC)** — the page wires `useEventSettingsForm`, mounts `EventDangerZoneSection`, `EventDatesEditor`, `EventImageControl`, and renders fields inline. Pull the JSX into `event-general-settings-view.tsx` (already a half-step away). [§5]

> **Bonus done — not in the Top 10 but adjacent:** ✓ Six pure display helpers extracted from `change-plan-modal-content.tsx` to `billing/lib/change-plan-modal-display.ts` with tests. [§4.4, Batch D]

### Top 5 things not to touch yet

1. **`use-autosave-form.ts` (325 LOC).** Healthy. Three module-specific hooks consume it. No symptoms.
2. **`leave-workspace-dialog.tsx`.** Carries the previous audit's `defer-until-drawer-stabilizes` flag for `DestructiveConfirmationDialogContent`. Lands cleanly after drawer-primitives split (#5).
3. **Authentication forms (`login`, `register`, `forgot-password`, `reset-password`).** They use `useForm` directly because they are one-shot submits, not autosaves. The audit already deferred these as `defer-until-admin-or-external`.
4. **`urql-client.ts` (347 LOC).** Infrastructure; the size is appropriate.
5. **The shell (`sidebar-nav`, `workspace-switcher`, `dashboard-topbar`, `route-shell/`).** Domain-coupled and stable; not a high-value churn target.

---

## 2. Current dashboard architecture assessment

### What is working well

- **Module convention** is consistent. Each domain has `components/`, `api/` (gql.tada hooks), optional `hooks/` (state/form), optional `lib/` (pure helpers), and `context/` only when global state actually exists. 34 module-lib `.ts` files exist with 128 unit tests covering the pure pieces.
- **Page→view pattern**, where applied, is clean and proven. `guestlists-page` + `guestlists-view` + `GuestlistsView.stories.tsx` is the reference. Same for items and event-memberships.
- **Permissions** are derived in containers and passed down as booleans to views. The `lib/permissions.ts` selectors (200 LOC) are pure, unit-tested, and not duplicated.
- **Form architecture** is two-tiered. `useAutosaveForm` (generic, 325 LOC) is wrapped by three module hooks (`useWorkspaceSettingsForm`, `useEventSettingsForm`, `useTimeRegionForm`). Rendering forms stay thin.
- **Route file routes** own URL/search shape and own the drawer URL state. Pages take resolved props from route loaders.
- **App shell** is fully separated from product modules and lives under `components/shell/`.
- **Account dialog** has a clean tab dispatcher pattern (`account-tab-panel.tsx`) and per-tab modules.
- **Existing Storybook coverage** is healthy: 106 dashboard stories across most product surfaces (per `pnpm check:storybook-coverage` advisory).

### What is starting to hurt

- **`drawer-primitives.tsx` is a junk drawer.** Generic surfaces, member-domain components, and pure formatters live together. Cross-module consumers reach in for unrelated pieces. Coverage skipped because of size + mixed concerns.
- **A handful of mega-files (≥ 400 LOC).** They consistently mix one or more of: multiple sibling components, ~150-200 LOC of inline helpers, ~50-100 LOC of form draft mapping. Each is one PR away from being readable.
- **Page→view inconsistency.** Three modules follow the pattern. Five page-shaped components still mix container and rendering directly (`workspace-activity-page`, `billing-settings-page`, `plans-pricing-page`, `billing-success-page`, `event-general-settings-page`, `members-list-page`, `roles-settings-page`).
- **`event-membership-dialogs.tsx` and other "dialogs.tsx" files** bundle 2-3 unrelated dialogs into one ~600 LOC file. No reason except they share a few helpers.
- **Drawer tab links duplicated three times.** Each detail drawer (member, role, invitation) has a local `TabLink` component wrapping TanStack `Link`.
- **Filter-state-to-URL pattern** is reimplemented in 4 pages. Each is small but the awkwardness adds up.
- **Pure formatters embedded in a UI file.** `formatAbsoluteDate`, `formatEventDateLabel`, `formatRelativeInviteTime`, `eventSwatchClassName`, `getWorkspaceRoleDescription` are pure, exported from `drawer-primitives.tsx`, and consumed across 5+ unrelated files. No tests.

### Where coupling is acceptable

- **Containers depending on GraphQL hooks.** That's their job. They live under `components/` rather than `pages/` only because the dashboard has no `pages/` layer (per `apps/dashboard/CLAUDE.md`).
- **Domain wrappers around primitives.** `ItemStatusBadge`, `GuestlistStatusBadge`, `BillingStatusBadge`, `WorkspaceAvatar` — these are the `§15.3` pattern doing exactly what was intended.
- **Module-local components.** Items, guestlists, events, workspaces own their components; cross-module imports are rare and usually contained (e.g., `formatUserName` from `member-row-model.ts` is consumed from 5 places — fine, helper lives in the appropriate domain).
- **Auth forms inline.** They are one-shot submits, not autosaves; sharing a hook would add ceremony.

### Where coupling is accidental

- **Member-domain DOM in `drawer-primitives.tsx`.** Header, role card, event-access box — these belong under `modules/workspaces/members/components/` once the file splits.
- **Formatters in a UI file.** Belong in `lib/`.
- **Cross-domain reach for `formatEventDateLabel`** in `member-event-access-card.tsx` (workspaces/members) and other call sites. This is a *symptom* of (1): the formatter was placed in `drawer-primitives.tsx` for proximity, not domain fit.
- **`useMembersPageData` context.** Used inside the member detail drawer to read members; this works but bypasses prop-driven rendering and prevents the drawer from being storied without `MembersPageProvider`. That's been worked around in Batch 6.4 (decorator wrap), but it remains a sign that the data flow can be cleaner.

---

## 3. Complexity inventory

All counts measured via `wc -l` on production `.tsx` / `.ts` files (excluding `*.stories.tsx`, `*.test.{ts,tsx}`, `routeTree.gen.ts`).

### 3.1 Largest TSX files (≥ 250 LOC)

| LOC | File | Module |
|---:|---|---|
| 779 | [`custom-field-drawer.tsx`](../../apps/dashboard/src/modules/guestlists/components/custom-field-drawer.tsx) | guestlists |
| 725 | [`guestlist-detail-panel.tsx`](../../apps/dashboard/src/modules/guestlists/components/guestlist-detail-panel.tsx) | guestlists |
| 586 | [`event-membership-dialogs.tsx`](../../apps/dashboard/src/modules/events/components/event-membership-dialogs.tsx) | events |
| 497 | [`role-detail-assigned-users-tab.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/role-detail-assigned-users-tab.tsx) | roles |
| 481 | [`time-region-section.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx) | workspaces/settings |
| 480 | [`item-detail-panel.tsx`](../../apps/dashboard/src/modules/items/components/item-detail-panel.tsx) | items |
| 478 | [`invitation-detail-drawer.tsx`](../../apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx) | invitations |
| 475 | [`drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) | _shared |
| 442 | [`custom-fields-tab.tsx`](../../apps/dashboard/src/modules/guestlists/components/custom-fields-tab.tsx) | guestlists |
| 440 | [`guestlists-view.tsx`](../../apps/dashboard/src/modules/guestlists/components/guestlists-view.tsx) | guestlists |
| 439 | [`activity-filter-bar.tsx`](../../apps/dashboard/src/modules/workspaces/activity/components/activity-filter-bar.tsx) | activity |
| 423 | [`invite-member-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/invitations/components/invite-member-dialog.tsx) | invitations |
| 416 | [`event-general-settings-page.tsx`](../../apps/dashboard/src/modules/events/components/event-general-settings-page.tsx) | events |
| 389 | [`guestlists-page.tsx`](../../apps/dashboard/src/modules/guestlists/components/guestlists-page.tsx) | guestlists |
| 379 | [`event-members-view.tsx`](../../apps/dashboard/src/modules/events/components/event-members-view.tsx) | events |
| 376 | [`invitation-event-access-editor.tsx`](../../apps/dashboard/src/modules/workspaces/invitations/components/invitation-event-access-editor.tsx) | invitations |
| 374 | [`role-create-drawer.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/role-create-drawer.tsx) | roles |
| 373 | [`change-plan-modal-content.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/change-plan-modal-content.tsx) | billing |
| 371 | [`member-activity-tab.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/member-activity-tab.tsx) | members |
| 347 | [`permission-draft-editor.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/permission-draft-editor.tsx) | roles |
| 342 | [`current-plan-card.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/current-plan-card.tsx) | billing |
| 340 | [`workspace-activity-page.tsx`](../../apps/dashboard/src/modules/workspaces/activity/components/workspace-activity-page.tsx) | activity |
| 334 | [`member-event-access-card.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/member-event-access-card.tsx) | members |
| 328 | [`activity-row.tsx`](../../apps/dashboard/src/modules/workspaces/activity/components/activity-row.tsx) | activity |
| 325 | [`role-detail-drawer.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/role-detail-drawer.tsx) | roles |
| 297 | [`members-list-table.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/members-list-table.tsx) | members |
| 296 | [`billing-settings-page.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/billing-settings-page.tsx) | billing |
| 290 | [`billing-success-surface.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/billing-success-surface.tsx) | billing |
| 290 | [`event-dates-editor.tsx`](../../apps/dashboard/src/modules/events/components/event-dates-editor.tsx) | events |
| 288 | [`invitation-acceptance.tsx`](../../apps/dashboard/src/modules/invite/components/invitation-acceptance.tsx) | invite |
| 286 | [`items-list-panel.tsx`](../../apps/dashboard/src/modules/items/components/items-list-panel.tsx) | items |
| 285 | [`plan-card.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/plan-card.tsx) | billing |
| 282 | [`roles-settings-page.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/roles-settings-page.tsx) | roles |
| 275 | [`role-detail-overview-tab.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/role-detail-overview-tab.tsx) | roles |
| 270 | [`workspace-settings-form.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/workspace-settings-form.tsx) | workspaces/settings |
| 260 | [`members-list-toolbar.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/members-list-toolbar.tsx) | members |
| 256 | [`member-details-tab.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/member-details-tab.tsx) | members |
| 256 | [`items-view.tsx`](../../apps/dashboard/src/modules/items/components/items-view.tsx) | items |
| 250 | [`item-list-page.tsx`](../../apps/dashboard/src/modules/items/components/item-list-page.tsx) | items |

### 3.2 Components importing GraphQL/API hooks

76 production `.tsx` files import from `@/modules/<x>/api/*`. Notable container-vs-view mismatches:

- **Containers** (correct): `guestlists-page`, `item-list-page`, `event-memberships-page`, `events-index-page`, `members-list-page`, `roles-settings-page`, `workspace-activity-page`, `billing-settings-page`, `plans-pricing-page`, `account-dialog`, `account-tab-panel` children, the auth forms, `create-workspace-form`, `invitation-acceptance`, `create-event-page`.
- **Components that should arguably take resolved data via props** (today reach for hooks directly): `member-detail-drawer.tsx` (uses `useMembersPageData` context to read members; could take `member` as prop), `role-detail-drawer.tsx` (uses `useRoleDetail` directly), `role-detail-assigned-users-tab.tsx` (queries assigned members), `member-activity-tab.tsx` (queries activity), `workspace-logo-control.tsx` (consumes mutations), `event-image-control.tsx` (consumes mutations).

These are not always wrong — drawers that own their own data fetch can be appropriate — but they make stories harder and lock cross-cutting refactors out. Worth noting case-by-case (§9).

### 3.3 Components with router/context coupling

`useNavigate`, `useRouter`, `useSearch`, `useParams`: ~112 import sites across modules. Heavy concentration in:

- App shell (expected): `workspace-switcher`, `dashboard-topbar`, `user-menu`, `breadcrumbs`.
- Detail drawers (URL-driven): all three of `member-detail-drawer`, `role-detail-drawer`, `invitation-detail-drawer`.
- Pages with route-based actions: `event-danger-zone-section` (navigates after delete), `event-general-settings-page`, `workspace-settings-form`, `account-dialog`, `roles-settings-page`.

Context hooks (`useActiveWorkspace`, `useActiveEvent`, `useRouteShell`, `useMembersPageData`, `useViewer`):

- `useActiveWorkspace` / `useActiveEvent` — used inside most module pages. Appropriate at the container layer; absent in `*-view.tsx` files (good).
- `useRouteShell` — used by `create-event-status-pill` to inject content into the shell's secondary slot. This is the blocker that kept the component out of Storybook (§9). One-off.
- `useMembersPageData` — surfaces members from `MembersPageProvider`. Consumed by `member-detail-drawer`, `member-details-tab`, `member-activity-tab`, `member-event-access-card`. Storybook decorator wraps a Provider; cleaner would be passing `member` as prop and letting the drawer be data-free.

### 3.4 Form complexity

`useForm` is called in 8 production files:

- 4 auth forms (`login`, `register`, `forgot-password`, `reset-password`).
- `create-workspace-form.tsx` (one-shot create).
- `password-tab.tsx` (one-shot password change).
- 4 form hooks (`useProfileForm`, `useWorkspaceSettingsForm`, `useEventSettingsForm`, `useTimeRegionForm`).

`useAutosaveForm` is consumed by 3 hooks (the latter three above). `useProfileForm` does not use it — worth checking if it should.

| File | Form pattern | LOC | Notes |
|---|---|---|---|
| [`use-autosave-form.ts`](../../apps/dashboard/src/components/form/use-autosave-form.ts) | shared core | 325 | Healthy abstraction. Has unit test. |
| [`use-workspace-settings-form.ts`](../../apps/dashboard/src/modules/workspaces/settings/hooks/use-workspace-settings-form.ts) | wrapping `useAutosaveForm` | 220 | Schema + autosave decision; reference shape. |
| [`use-event-settings-form.ts`](../../apps/dashboard/src/modules/events/hooks/use-event-settings-form.ts) | wrapping `useAutosaveForm` | 279 | Mirror of workspace-settings hook. |
| [`use-time-region-form.ts`](../../apps/dashboard/src/modules/workspaces/settings/hooks/use-time-region-form.ts) | wrapping `useAutosaveForm` | 168 | Smaller scope, same pattern. |
| [`use-profile-form.ts`](../../apps/dashboard/src/modules/account/hooks/use-profile-form.ts) | bare `useForm` | 200 | Worth checking whether autosave fits. |
| [`password-tab.tsx`](../../apps/dashboard/src/modules/account/components/password-tab.tsx) | bare `useForm` | 189 | One-shot; autosave does not apply. |
| Auth forms (×4) | bare `useForm` | 153-207 each | One-shot submits; no autosave. |
| [`form-errors.ts`](../../apps/dashboard/src/lib/form-errors.ts) | error-handling helper | 246 | Used by 7+ files. |

### 3.5 Components without stories that are visually meaningful (post-Phase 6)

Per the advisory missing list (`pnpm check:storybook-coverage`):

| File | Reason story is missing |
|---|---|
| `apps/dashboard/src/components/drawer/drawer-primitives.tsx` | Mixed-concern file; §15.10 defer |
| `apps/dashboard/src/components/layout/dashboard-layout.tsx` | App shell |
| `apps/dashboard/src/components/shell/dashboard-{sidebar,topbar}.tsx` | App shell |
| `apps/dashboard/src/components/shell/user-menu.tsx` | App shell |
| `apps/dashboard/src/components/shell/route-shell/provider.tsx` | App shell |
| `apps/dashboard/src/components/form/form.tsx` | Logic-heavy form provider wrapper |
| `apps/dashboard/src/components/data-display/workspace-avatar.tsx` | Domain wrapper, advisory only |
| `modules/events/create-event/components/create-event-status-pill.tsx` | `useRouteShell` blocker |
| `modules/workspaces/billing/components/billing-{settings,success,plans-pricing}-page.tsx` | No page→view split yet |
| `modules/workspaces/activity/components/workspace-activity-page.tsx` | No page→view split yet |
| `modules/events/components/event-general-settings-page.tsx` | No page→view split |
| Account/auth forms | Out of Phase 6 scope, deferred |

The audit-deferred items (`leave-workspace-dialog`, etc.) are not relisted.

---

## 4. High-impact refactor opportunities

Each opportunity below lists problem, files, proposed shape, why it helps, what stays unchanged, risk, first PR, and verification.

### 4.1 Pure formatters trapped in `drawer-primitives.tsx`

**Problem.** Five exported helpers from a "drawer primitives" file are pure functions, consumed by components across `modules/events`, `modules/workspaces/members`, `modules/workspaces/invitations`, and `modules/workspaces/settings`. Their location prevents `drawer-primitives.tsx` from being storied and prevents the file from being split (any move requires moving the formatters first).

**Current files.**
- Exports in [`drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx):
  - `formatAbsoluteDate(value: string): string` (line 405)
  - `getWorkspaceRoleDescription(role, t)` (line 412)
  - `eventSwatchClassName(eventId: string): string` (line 443)
  - `formatEventDateLabel(event)` (line 454)
  - `formatRelativeInviteTime(...)` (line 465)
- Consumers (sampled): `member-detail-drawer.tsx`, `member-details-tab.tsx`, `member-event-access-card.tsx`, `invitation-detail-drawer.tsx`, `invitation-event-access-editor.tsx`.

**Proposed shape.** Move to:
- `apps/dashboard/src/lib/format-date.ts` — `formatAbsoluteDate` (truly generic).
- `apps/dashboard/src/modules/events/lib/format-event-display.ts` — `formatEventDateLabel`, `eventSwatchClassName` (event-domain).
- `apps/dashboard/src/modules/workspaces/members/lib/format-invite.ts` — `formatRelativeInviteTime`.
- `apps/dashboard/src/modules/workspaces/roles/lib/role-display.ts` — `getWorkspaceRoleDescription`.

Each file accompanied by `.test.ts` covering the formatting cases.

**Why this helps.** Pure functions get unit tests; drawer-primitives loses ~70 LOC and 5 export sites; cross-module reach disappears (each formatter lives where its data shape lives); next drawer-primitives split is no longer formatter-blocked.

**What stays unchanged.** Function signatures, return values, all behavior. Consumer imports update via a one-time find/replace.

**Risk.** Low. Pure functions; tests will catch any subtle behavior change.

**First PR.** Move + add tests + update imports. One commit.

**Verification.** `pnpm typecheck && pnpm lint && pnpm test`. Each new test file should have ≥ 2 cases.

### 4.2 Split `custom-field-drawer.tsx` (779 LOC)

**Problem.** A single drawer file contains 5 components plus 11 exported/local helpers. The helpers (form draft mapping, validation, error mapping, field-type labeling) are pure but never tested. The two inner subcomponents (`OptionsEditor`, `OptionRow`) are story-worthy but locked inside.

**Current file.** [`custom-field-drawer.tsx`](../../apps/dashboard/src/modules/guestlists/components/custom-field-drawer.tsx).

**Proposed shape.**
- Keep `custom-field-drawer.tsx` (the drawer shell + draft state + submit). Goal: ≤ 350 LOC.
- New sibling `custom-field-options-editor.tsx` — `OptionsEditor` + `OptionRow` + `FieldControl` + `SwitchRow`.
- Move helpers to `apps/dashboard/src/modules/guestlists/lib/custom-field-form.ts` and add `custom-field-form.test.ts`:
  - `emptyFieldDraft`, `fieldToDraft`, `draftToCreateInput`, `draftToUpdateInput`, `optionsInput`
  - `validateFieldDraft`, `mapFieldError`, `stringifyDefaultValue`, `nullableTrim`, `fieldTypeLabel`, `defaultValuePlaceholder`

**Why this helps.** Drawer becomes storyable (the helpers were the storyability blocker). Helpers become testable. Each piece becomes navigable.

**What stays unchanged.** Drawer UX, submit behavior, mode shape (`closed | create | edit`), i18n keys.

**Risk.** Medium. Many helpers, many call sites internal to the drawer. TypeScript will catch most. Unit tests should land before the move to lock in current behavior.

**First PR.** Move helpers to lib (no behavior change) + add tests. Sibling component extract is a follow-up PR.

**Verification.** Existing custom-fields-tab integration still renders; `pnpm test` adds new green tests; `pnpm typecheck` green.

### 4.3 Split `event-membership-dialogs.tsx` (586 LOC)

**Problem.** Three independent dialogs in one file: `AddEventMemberDialog` (220 LOC), `ChangeEventRoleDialog` (170), `RevokeEventAccessDialog` (77). They share `RoleSelectField` (54) and `formatMemberOption`. Story coverage is currently coarse (one story file would cover three dialogs awkwardly).

**Current file.** [`event-membership-dialogs.tsx`](../../apps/dashboard/src/modules/events/components/event-membership-dialogs.tsx).

**Proposed shape.**
- `add-event-member-dialog.tsx`
- `change-event-role-dialog.tsx`
- `revoke-event-access-dialog.tsx`
- `event-membership-role-select-field.tsx` (`RoleSelectField` + helpers) — sibling, not lib (`Select`/`SelectContent` are UI primitives, not pure functions).
- `formatMemberOption` → move to `events/lib/event-membership-display.ts` (pure).

Existing import sites (`event-members-view.tsx`) update once.

**Why this helps.** Each dialog gets its own story; the file is no longer a wall of `// === DIALOG 2 ===` style comments; revoke is easier to find.

**What stays unchanged.** Dialog APIs, copy, GraphQL flow, retry-on-partial-failure logic.

**Risk.** Low-medium. Mechanical split. Shared helper is preserved; only its location changes.

**First PR.** Single PR with one commit per dialog + one for the helper move. Or one cohesive commit; both acceptable.

**Verification.** `pnpm typecheck && pnpm lint && pnpm test && pnpm --filter @runsheet/dashboard storybook:test`.

### 4.4 Split `change-plan-modal-content.tsx` (373 LOC)

**Problem.** Six exported helpers plus the main `ChangePlanModalBody` plus 3 inner subcomponents (`HeaderDescription`, `FlowNote`, `EnterpriseContactLink`, `PlanOptionRow`). The exports are heterogeneous: `intervalLabel`, `flowNoteKey`, `ChangePlanModalBody`. The mixing makes the file's contract unclear.

**Current file.** [`change-plan-modal-content.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/change-plan-modal-content.tsx).

**Proposed shape.**
- Keep `change-plan-modal-content.tsx` as the body component.
- New sibling `change-plan-modal-plan-option-row.tsx` for the row.
- Move pure helpers to `billing/lib/change-plan-modal-display.ts`: `intervalLabel`, `flowNoteKey`, `planPriceParts`, `limitText`, `planSummary`, `orderedChangePlanPlans`. Add unit tests.

**Why this helps.** Modal body shrinks to ~150 LOC; helpers become testable; story coverage stays per-component.

**Risk.** Medium. Several internal callers; TypeScript is sufficient to catch errors.

### 4.5 Split `role-detail-assigned-users-tab.tsx` (497 LOC)

**Problem.** A drawer tab file is nearly 500 LOC because it embeds search/filter state, the data-table column definitions, the load-more handler, and the empty state. Storied once (Batch 6.4) but at a meaningful provider cost.

**Current file.** [`role-detail-assigned-users-tab.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/role-detail-assigned-users-tab.tsx).

**Proposed shape.**
- Keep the tab as container.
- Extract column-definitions to `roles/lib/role-assigned-users-columns.ts` or a sibling `role-assigned-users-columns.tsx` if JSX-bearing.
- Extract filter/sort state to a tiny `roles/hooks/use-assigned-users-filters.ts`.
- Move pure mapping helpers (e.g., `toAssignedUserRow`) to `roles/lib/role-assigned-users-model.ts` with tests.

**Risk.** Medium. The tab is one of the larger pieces of Batch 6.4 story coverage; the story decorator should stay stable.

### 4.6 Split `time-region-section.tsx` (481 LOC)

**Problem.** A single section file with a timezone picker, locale picker, week-start selector, and a lot of layout. Time-region preferences are also implemented twice (the hook is 168 LOC, the lib is 247 LOC).

**Current file.** [`time-region-section.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx).

**Proposed shape.**
- Extract `TimezonePickerField`, `LocalePickerField`, `WeekStartField` to sibling files.
- Make sure pure helpers live under `workspaces/settings/lib/time-region-preferences.ts`.

**Risk.** Medium. The section currently has 3 story variants — keep them green.

### 4.7 Pull queries out of `member-detail-drawer.tsx` (165 LOC, but provider-coupled)

**Problem.** The drawer reads `useMembersPageData()` to look up the member. Stories must wrap in `MembersPageProvider`. A cleaner contract: route loader resolves member → page passes `member` prop → drawer renders.

**Current file.** [`member-detail-drawer.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/member-detail-drawer.tsx).

**Proposed shape.** The drawer accepts `member: WorkspaceMemberDetail | null` and `viewerId: string` as props. The page (or route) decides what to do when `member` is `null` (loading / not-found). Members-page context narrows to true page state (filters, selected row), not "look up a member by id."

**Risk.** Medium. Cross-cuts members-list-page and the drawer route. Worth doing **after** §5 (page→view split) so the page already exposes the selected member as state.

### 4.8 Split `invitation-detail-drawer.tsx` (478 LOC)

**Problem.** Drawer shell + details tab + event-access tab + helpers in one file. The pattern matches §4.3 — split by tab.

**Current file.** [`invitation-detail-drawer.tsx`](../../apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx).

**Proposed shape.**
- `invitation-detail-drawer.tsx` — the `Sheet` wrapper + tab strip (using shared `DrawerTabLink` from §6.1).
- `invitation-details-tab.tsx` — first tab content.
- `invitation-event-access-tab.tsx` — second tab content.
- Helpers (`readMemberListSortKey`, `readMemberListSortDirection`, `formatInviteeName`) to lib.

**Risk.** Medium. Carefully thread tab content props.

---

## 5. Page→view split candidates

The §8.3 convention ([guestlists-page + guestlists-view + GuestlistsView.stories.tsx](../../apps/dashboard/src/modules/guestlists/components/guestlists-page.tsx)) is the reference. Each candidate below would land in three files: `<x>-page.tsx` (container), `<x>-view.tsx` (props-driven), `<X>View.stories.tsx` (Storybook).

Ranked by Impact × Confidence ÷ Effort.

| Page (current LOC) | Proposed view component | Dependencies to keep in container | Props passed to view | Storybook benefit | Risk |
|---|---|---|---|---|---|
| [`workspace-activity-page.tsx`](../../apps/dashboard/src/modules/workspaces/activity/components/workspace-activity-page.tsx) (340) | `WorkspaceActivityView` | `useWorkspaceActivity`, `useWorkspaceMembers`, `useRoles`, filter→URL sync | rows, groups, actorOptions, filters, activeChips, fetching/error states, `onFiltersChange`, `onRetry`, `onOpenMobileFilters` | high — currently no story | low |
| [`billing-settings-page.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/billing-settings-page.tsx) (296) | `BillingSettingsView` | 6 GraphQL hooks, portal flow, reactivate flow | billing, usage, invoices, plan-catalog, portalRetry, banners (canceling/over-limit/etc.), `onManageBilling`, `onReactivate`, `onChangePlan` | high — currently no story; §6.5 deferred | low |
| [`plans-pricing-page.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/plans-pricing-page.tsx) (188) | `PlansPricingView` | workspace + billing + plan catalog | plans, currentPlan, billingInterval, `onSelectInterval`, `onSelectPlan` | high — §6.5 deferred | low |
| [`billing-success-page.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/billing-success-page.tsx) (smaller) | `BillingSuccessView` | route search params, bootstrap refresh | billing snapshot, plan, timed-out state, `onRefresh` | medium — §6.5 deferred | low |
| [`event-general-settings-page.tsx`](../../apps/dashboard/src/modules/events/components/event-general-settings-page.tsx) (416) | `EventGeneralSettingsView` | `useEventSettingsForm` (already a hook), `useActiveEvent` | form state, save status, slug dialog state, danger zone child JSX, image control child JSX, dates editor child JSX | medium — settings forms benefit from visual snapshot stories | medium (the form hook holds state; props would mirror what the hook returns) |
| [`members-list-page.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/members-list-page.tsx) (207) | `MembersListView` | `useWorkspaceMembers`, `useWorkspaceRoleOptions`, row filtering | rows, table column defs, sort/search/filter state + callbacks, drawer JSX slot | medium — partly handled by Batch 6.4 stories; §6.4 deferred this split | medium |
| [`roles-settings-page.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/roles-settings-page.tsx) (282) | `RolesSettingsView` | `useRoles`, `usePermissionCatalog`, filter/sort state | systemRows, customRows, scope/type/sort/search state + callbacks, drawer JSX slot | medium — §6.4 deferred this split | medium |

For all of these, the prereq pattern is identical:

1. Read existing GraphQL/state hooks at the top of the page.
2. Derive the resolved props (rows, options, fetching, error, callbacks).
3. Render `<View ...resolvedProps />`.
4. Move all JSX into the view file, take props in.
5. Add a `<X>View.stories.tsx` with at least: `Default`, one `Loading`, one `Error`, one `Empty` if meaningful.

---

## 6. Drawer/detail architecture opportunities

### 6.1 Shared `DrawerTabLink` (3 duplicates)

Three drawers each define a local tab-link component:

- [`member-detail-drawer.tsx:123`](../../apps/dashboard/src/modules/workspaces/members/components/member-detail-drawer.tsx) — `DrawerTabLink`.
- [`role-detail-drawer.tsx:294`](../../apps/dashboard/src/modules/workspaces/roles/components/role-detail-drawer.tsx) — `TabLink`.
- [`invitation-detail-drawer.tsx:424`](../../apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx) — `InvitationTabLink`.

All wrap TanStack `Link` with active-state styling and a label. Extract to `apps/dashboard/src/components/drawer/drawer-tab-link.tsx`. Generic enough to be dashboard-shared; not yet generic enough for `packages/ui` (the active state depends on TanStack `Link` semantics). Story is trivial.

### 6.2 Decompose `drawer-primitives.tsx` (after §4.1)

Once formatters move out (§4.1), the file is ~400 LOC of UI-only exports. Split by concern, all under `apps/dashboard/src/components/drawer/`:

- `drawer-primitives.tsx` keeps the generic surfaces: `DrawerSection`, `PropertyRows`, `CompactSelect`, `DangerZone`, `DestructiveConfirmationDialogContent` (~180 LOC). Storyable.
- New `member-drawer-header.tsx`: `MemberDrawerHeader` (~70 LOC). Domain-specific; storyable.
- New `member-drawer-status.tsx`: `ActiveStatusBadge`, `PendingInviteStatusBadge` (~25 LOC). Domain wrappers around `StatusBadge`.
- New `member-drawer-role-card.tsx`: `DrawerRoleCard`, `EventAccessAllEventsBox` (~120 LOC). Member/role-domain.
- New `drawer-tab-link.tsx`: from §6.1.

**Important:** Per the previous audit (§4.7 of [ui-extraction-opportunities.md](ui-extraction-opportunities.md)), this file was deferred for `drawer-stabilizes` because of frequent direct edits. Verify churn has settled before starting. If the most recent edit on the file is still HEAD (or close), defer further. As of `2026-05-26` the latest commit is `02bed44e` (pre-Phase-6).

### 6.3 Optional: `DetailDrawerFrame`

If §6.1 + §6.2 + §4.7 (member drawer prop-driven) all land, the three detail drawers become structurally identical: `Sheet → DrawerHeader → DrawerTabLinkRow → DrawerTabBody`. At that point a `DetailDrawerFrame` dashboard helper is justified. Until then, keep the three drawers as siblings with the same shape; do not abstract early.

### 6.4 Defer: `LeaveWorkspaceDialog` migration to `ConfirmDialog`

Per the previous audit, this is still gated on `drawer-primitives.tsx` (the dialog embeds `DestructiveConfirmationDialogContent`). After §6.2 the `DestructiveConfirmationDialogContent` itself can be migrated, and then leave-workspace becomes a normal `ConfirmDialog` adopter.

---

## 7. Form architecture opportunities

### 7.1 Profile-form: decide whether autosave applies

[`use-profile-form.ts`](../../apps/dashboard/src/modules/account/hooks/use-profile-form.ts) is 200 LOC and uses bare `useForm`. Compare with [`use-workspace-settings-form.ts`](../../apps/dashboard/src/modules/workspaces/settings/hooks/use-workspace-settings-form.ts) (220 LOC) which wraps `useAutosaveForm`. If the UX intent is per-field save (matching workspace/event settings), refactor. If it's a single "Save" button (one-shot), leave alone. **Decision required from product / current UX intent**; refactor only after that.

### 7.2 Workspace settings form is already clean

[`workspace-settings-form.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/workspace-settings-form.tsx) (270 LOC) delegates everything to `useWorkspaceSettingsForm`. No refactor needed.

### 7.3 Event settings page mixes form rendering with shell

[`event-general-settings-page.tsx`](../../apps/dashboard/src/modules/events/components/event-general-settings-page.tsx) (416 LOC) is a settings page that wires `useEventSettingsForm` and renders fields + danger zone + dates + image control. The form hook is right; the page is just doing too much JSX inline. Best handled by §5 (page→view split).

### 7.4 Auth forms: out of scope

Per the previous audit, the auth bundle is `defer-until-admin-or-external`. They stay as-is.

### 7.5 What belongs in `lib/`

The pattern observed:

- Schema definitions (`workspaceNameSchema`, etc.) live in `@runsheet/validation`. ✓
- Per-field error mapping lives in module-local `*-error-map.ts` (e.g., `event-membership-error-map.ts`, `billing-error-map.ts`). ✓
- Autosave decision functions (`getWorkspaceSettingsAutosaveDecision`, `getEventSettingsAutosaveDecision`) live in module-local `*-autosave.ts`. ✓
- Form draft mapping (e.g., `customFieldFieldToDraft`, `customFieldDraftToInput`) is currently **inlined in components** (§4.2). Should move to lib.

### 7.6 What should stay inline

- React Hook Form callback wiring (`form.handleSubmit(...)`, `Controller` render).
- UI states tied to a specific control (e.g., the keyboard handler that fires `commitField` on Enter).
- Conditional disabled props derived from permissions.

These are JSX/event-handler glue; they belong with the JSX.

---

## 8. Table/list/filter opportunities

### 8.1 DataTable usage is consistent

[`@runsheet/ui/data-table`](../../packages/ui/src/data-table/) is consumed via `useDataTable` in members (`members-list-page.tsx`, `members-list-table.tsx`, `members-list-toolbar.tsx`), in roles (`roles-settings-table.tsx`, `role-detail-assigned-users-tab.tsx`), and elsewhere. The pattern is healthy. No dashboard wrapper needed.

### 8.2 Toolbars are domain-specific

Each toolbar is its own file (`MembersToolbar`, `EventsToolbar`, `ActivityFilterControls`, `RolesFilterBar`). Cross-toolbar duplication is low. No standardization PR.

### 8.3 URL-synced filter state

The duplicated pattern is **filter state ↔ URL search**. The 4-5 pages with URL-synced filters each implement their own `useNavigate({ search: ... })` + `parse search` cycle:

- `events-index-page` (event-list-search lib has helpers but the page wires it inline)
- `members-list-page` (`members-list-search` lib)
- `roles-settings-page` (state-only, no URL today)
- `workspace-activity-page` (filters passed in via route)
- `events-toolbar` (search state)

A small generic in `apps/dashboard/src/lib/use-search-state.ts`:

```ts
function useSearchState<T>(
  route: RouteApi,
  parse: (search: unknown) => T,
  defaults: T,
): { state: T; update: (next: Partial<T>) => void }
```

would let each page write `const { state, update } = useSearchState(route, parseEventSearch, DEFAULT_EVENT_SEARCH)`. Optional; not high-priority. Worth doing once §5 (page→view splits) reveals identical wiring in 3+ pages.

### 8.4 Row action patterns

Rows (`item-list-row`, `guestlist-list-row`, `events-mobile-row`, `event-membership-row`, `activity-row`, `invoice-row`, `usage-limit-row`, `members-list-table → MemberMobileRow`) follow per-domain shapes. Cross-row duplication is low. No standardization PR.

---

## 9. Storyability blockers

For each skipped/deferred story, the refactor that would unblock it:

| Component | Story status | Blocker | Refactor |
|---|---|---|---|
| `create-event-status-pill.tsx` | not storied | `useRouteShell` injects content into shell secondary slot | Either split into a pure pill component + a shell-side-effect hook, or accept this stays out of scope. Low priority. |
| `drawer-primitives.tsx` exports | not storied | Mixed concerns | §6.2 split. |
| `billing-settings-page.tsx`, `plans-pricing-page.tsx`, `billing-success-page.tsx` | not storied | No page→view split | §5. |
| `workspace-activity-page.tsx` | not storied | No page→view split | §5. |
| `event-general-settings-page.tsx` | not storied | No page→view split | §5. |
| `event-membership-dialogs.tsx` (3 dialogs) | one shared story would be confusing | Three dialogs in one file | §4.3 split. |
| `custom-field-drawer.tsx` inner subcomponents | not storied | Locked inside | §4.2 split. |
| `change-plan-modal-content.tsx` helpers | not storied | Helpers exported alongside component | §4.4 split. |
| `leave-workspace-dialog.tsx` | deferred | Uses drawer-primitives | After §6.2. |
| Auth forms | deferred | Out of Phase 6 scope; admin/external candidate | Stays deferred. |
| `member-detail-drawer.tsx` | storied with `MembersPageProvider` decorator | Reads from context | §4.7 — make member a prop, drop the decorator. Optional. |

---

## 10. Dashboard shared-layer decision

The current shared layer is:

```
apps/dashboard/src/components/
  data-display/   # workspace-avatar, url-slug-preview
  drawer/         # drawer-primitives (today: monolith)
  form/           # form, use-autosave-form, danger-action-button
  layout/         # dashboard-layout
  routing/        # button-link, route-error-state, route-not-found-state, unfinished-route-state
  shell/          # sidebar-nav, workspace-switcher, breadcrumbs, route-shell/, etc.
```

### Should this evolve?

**Recommendation: keep the current six-folder layout. Add no new top-level subfolders. Add module-local subfolders only where a module accumulates > 8 components in one folder.**

Reasoning:

- The previous UI extraction audit already concluded that cross-module duplication doesn't justify a new subfolder. That conclusion still holds after this audit's additional digging.
- New shared helpers proposed by this audit fit into the existing folders:
  - `DrawerTabLink` → `components/drawer/`.
  - `MemberDrawerHeader` / `MemberDrawerStatus` / `MemberDrawerRoleCard` → `components/drawer/` (member-domain but used only inside drawers; the file paths announce that).
  - `useSearchState` (optional) → `lib/use-search-state.ts`.
  - Formatters (§4.1) → `lib/` (root) or module lib (`events/lib/`, `members/lib/`).
- A `components/detail/` or `components/dialog/` or `components/list/` subfolder would add taxonomy decisions for what is currently a flat, well-understood layout. No symptom calls for it.
- A `components/page/` is an explicit anti-pattern from `apps/dashboard/CLAUDE.md` ("Do not add a default `pages/` layer").

### Module-local subfolders

For modules that exceed 8-10 components in a single `components/` folder, a one-level subfolder by feature is reasonable. Today no module meets that threshold cleanly. `modules/workspaces/billing/components/` has 30 files — but the file naming (`billing-*`, `plan-*`, `change-plan-*`, `feature-comparison-*`, `usage-*`) already groups them visually and they all consume the same `useWorkspaceBilling` hook. Leave alone.

### Naming

- Story files: dashboard uses PascalCase (`MembersListToolbar.stories.tsx`); `packages/ui` uses kebab-case. Per the migration plan §9.2, do not rename in this audit. A future Phase 7 cleanup could normalize.
- Components: kebab-case file, PascalCase export. Consistent.
- Hooks: `use-<thing>.ts` consistent.
- Libs: domain-y kebab-case (`format-event-display.ts`, `member-row-model.ts`). Consistent.

No naming or folder-structure refactors recommended right now.

---

## 11. Proposed roadmap

Phased so each phase is independently mergeable and verifiable.

### Phase A — Small cleanup PRs (1-2 weeks)

**Goal:** Move pure helpers to lib; add unit tests; unblock later phases.

Files likely touched:
- `apps/dashboard/src/components/drawer/drawer-primitives.tsx` (remove formatter exports)
- 5 new lib files + 5 new test files (per §4.1)
- ~10 consumer files (import path updates)

Acceptance criteria:
- [ ] Each new lib file has ≥ 2 unit test cases.
- [ ] `pnpm typecheck && pnpm lint && pnpm test` green.
- [ ] No `drawer-primitives` exports remain pure helpers (only UI components).
- [ ] `pnpm --filter @runsheet/dashboard storybook:test` green (no story changes).

Verification: standard six-gate run.

Hard stops:
- Do not touch any drawer-primitives UI component in this phase.
- Do not introduce new abstractions.

### Phase B — Page→view splits (2-3 weeks)

**Goal:** Apply the §8.3 convention to the remaining 5-7 unsplit pages; add `View` stories.

Order (small to large):

1. `plans-pricing-page` → `+ plans-pricing-view + PlansPricingView.stories.tsx`.
2. `billing-success-page` → `+ billing-success-view + BillingSuccessView.stories.tsx` (some view-related pieces already exist).
3. `workspace-activity-page` → `+ workspace-activity-view + WorkspaceActivityView.stories.tsx`.
4. `billing-settings-page` → `+ billing-settings-view + BillingSettingsView.stories.tsx`.
5. `members-list-page` → `+ members-list-view` (revisit Batch 6.4's deferred split).
6. `roles-settings-page` → `+ roles-settings-view`.
7. `event-general-settings-page` → `+ event-general-settings-view`.

Acceptance criteria (per split):
- [ ] Container keeps all hooks/state.
- [ ] View accepts only props + callbacks.
- [ ] Story renders without `urql`/router unless previously required by a child.
- [ ] Existing tests + storybook:test green.

Verification: standard six-gate run, plus a visual smoke story for each new view (Default + Loading + Error + Empty where meaningful).

Hard stops:
- Do not introduce new view-only props that change child contracts.
- Do not refactor existing children inside the views (save for Phase C/D).

### Phase C — Drawer/detail cleanup (2-3 weeks, after Phase A)

**Goal:** Split `drawer-primitives.tsx`; extract shared `DrawerTabLink`; optionally introduce `DetailDrawerFrame`.

Order:

1. Extract `DrawerTabLink` to `components/drawer/drawer-tab-link.tsx`; update 3 drawers (§6.1).
2. Split `drawer-primitives.tsx` into the four target files (§6.2).
3. Migrate `leave-workspace-dialog` to `ConfirmDialog` (now unblocked).
4. Optional: prop-drive `member-detail-drawer.tsx` (§4.7).

Acceptance criteria:
- [ ] `drawer-primitives.tsx` exports only generic surfaces; member-domain components are in their own files.
- [ ] Each new file has a colocated story.
- [ ] No consumer reaches into a file outside its concern.
- [ ] `pnpm --filter @runsheet/dashboard storybook:test` green.

Hard stop:
- If `drawer-primitives.tsx` has received commits in the last 2 weeks, defer this phase.

### Phase D — Form complexity cleanup (1-2 weeks)

**Goal:** Verify form patterns are consistent; only refactor where symptoms exist.

1. Decide on profile-form autosave-vs-one-shot (§7.1).
2. After page→view splits land (Phase B), evaluate whether any settings page would benefit from extracting per-field renderers into separate files (low priority unless symptoms appear).

Acceptance criteria:
- [ ] All four `use-*-form.ts` hooks have ≥ 80% test coverage of their submission decision logic.
- [ ] No form file is > 300 LOC unless it's a one-shot multi-section form (auth/register).

Hard stop:
- Do not unify auth forms into a shared hook.
- Do not move `useAutosaveForm` to `packages/ui`.

### Phase E — Table/list standardization (1 week, optional)

**Goal:** If 3+ pages end up with identical URL-search-state plumbing after Phase B, extract `useSearchState` (§8.3). Otherwise: skip.

Acceptance criteria:
- [ ] Hook has unit tests for parse/merge.
- [ ] Consumers drop ≥ 15 LOC each.

Hard stop:
- If only 2 callers, do not extract.

### Phase F — Storyability follow-ups (rolling)

**Goal:** As mega-files split (§4.2 / §4.3 / §4.4 / §4.5 / §4.8), add colocated stories for the new sibling components.

Acceptance criteria:
- [ ] Each split component has at least a `Default` story.
- [ ] Advisory missing-stories count drops by the number of new components.

---

## 12. First 3 implementation prompts

Copy-paste ready. Each is small and bounded.

### Prompt 1 — Move pure formatters out of `drawer-primitives.tsx`

```
Move the five pure formatters currently exported from
apps/dashboard/src/components/drawer/drawer-primitives.tsx into module-local
lib files, add unit tests, and update all import sites. Do not touch any
React component inside drawer-primitives.tsx.

Formatters to move:
- formatAbsoluteDate(value: string): string → apps/dashboard/src/lib/format-date.ts
- formatEventDateLabel(event) + eventSwatchClassName(eventId) → apps/dashboard/src/modules/events/lib/format-event-display.ts
- formatRelativeInviteTime(...) → apps/dashboard/src/modules/workspaces/members/lib/format-invite.ts
- getWorkspaceRoleDescription(role, t) → apps/dashboard/src/modules/workspaces/roles/lib/role-display.ts

For each move:
1. Create the new file with the function moved verbatim. Add a JSDoc one-liner.
2. Add a colocated *.test.ts with ≥ 2 cases covering common shapes.
3. Update every import site (use grep / find-references).
4. Delete the export from drawer-primitives.tsx.

Verification:
- pnpm typecheck && pnpm lint && pnpm test && pnpm check:storybook-boundaries
  && pnpm check:storybook-coverage && pnpm --filter @runsheet/dashboard storybook:test
- All previously passing.

Constraints:
- Do not change function signatures.
- Do not modify any React component.
- Do not introduce barrel index.ts files.

Commit strategy:
- One commit per file move OR one cohesive commit if the diff is small and clearly scoped.
```

### Prompt 2 — Extract shared `DrawerTabLink`

```
Extract the three near-identical drawer tab-link components in
apps/dashboard/src/modules/workspaces/{members,roles,invitations}/components/
into a single shared component at:
  apps/dashboard/src/components/drawer/drawer-tab-link.tsx

Inspect first:
- apps/dashboard/src/modules/workspaces/members/components/member-detail-drawer.tsx:123 (DrawerTabLink)
- apps/dashboard/src/modules/workspaces/roles/components/role-detail-drawer.tsx:294 (TabLink)
- apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx:424 (InvitationTabLink)

Design notes:
- The shared component wraps TanStack `Link` and accepts: active flag, children,
  the same routing props each consumer currently passes (`to`, `params`, `search`).
- Keep it generic; do not bake in member/role/invitation-specific concepts.

Replace all three local definitions with the shared component. Delete the
three local types.

Add a colocated story `DrawerTabLink.stories.tsx` with at least
`Active` and `Inactive` variants. Use `parameters.app: { route: STORYBOOK_ROUTE }`.

Verification:
- pnpm typecheck && pnpm lint && pnpm test && pnpm check:storybook-boundaries
  && pnpm check:storybook-coverage && pnpm --filter @runsheet/dashboard storybook:test

Constraints:
- Do not touch drawer-primitives.tsx in this PR.
- Do not change the tab text or routing behavior of any drawer.
- Do not change the URL semantics of the three drawer routes.

Commit strategy: single cohesive commit.
```

### Prompt 3 — Split `workspace-activity-page` into page + view

```
Apply the §8.3 page→view convention from frontend-ui-migration-plan.md to
apps/dashboard/src/modules/workspaces/activity/components/workspace-activity-page.tsx.

Reference for the convention:
- apps/dashboard/src/modules/guestlists/components/guestlists-page.tsx (container)
- apps/dashboard/src/modules/guestlists/components/guestlists-view.tsx (view)
- apps/dashboard/src/modules/guestlists/components/GuestlistsView.stories.tsx (story)

Goal:
1. Keep `workspace-activity-page.tsx` as the container. It keeps all hooks
   (useWorkspaceActivity, useWorkspaceMembers, useRoles, filter state, etc.).
2. Create `workspace-activity-view.tsx` as the pure view. It accepts only
   resolved props: rows, groups, actorOptions, filters, activeChips,
   activityFormatContext, fetching/error states, callbacks
   (onFiltersChange, onOpenMobileFilters, onRetry).
3. Move all JSX from the container into the view; the container renders
   `<WorkspaceActivityView ...resolvedProps />`.
4. Add `WorkspaceActivityView.stories.tsx` with at least: `Default`,
   `Loading`, `Empty`, `Error`. Use existing factories from
   apps/dashboard/src/storybook/mocks/factories.ts where possible; if a
   new factory is needed by ≥ 2 stories, add it; otherwise inline the data.
5. Wrap stories in `parameters.app: { workspace }` where required by child
   components. Otherwise `parameters.app: {}` is sufficient.

Verification:
- pnpm typecheck && pnpm lint && pnpm test && pnpm check:storybook-boundaries
  && pnpm check:storybook-coverage && pnpm --filter @runsheet/dashboard storybook:test
- The advisory "missing stories" count for apps/dashboard/src/modules
  should drop by 1.

Constraints:
- Do not refactor any child component (`ActivityFilterControls`,
  `ActivityTimeline`, etc.).
- Do not change route signature, search params, or GraphQL operations.
- Do not move logic into lib unless it is already pure and shared.

Commit strategy: one commit for the split, one commit for the story.
```

---

## 13. No-action / defer list

Things that look tempting but should not be touched yet.

| Item | Why defer |
|---|---|
| `urql-client.ts` | Infrastructure; size is appropriate. |
| `use-autosave-form.ts` | Healthy; three consumers; no symptoms. |
| Auth forms | Out of scope per previous audit; admin/external candidate. |
| `dashboard-sidebar.tsx`, `dashboard-topbar.tsx`, `breadcrumbs.tsx`, `sidebar-nav.tsx`, `user-menu.tsx`, `workspace-switcher.tsx`, `route-shell/` | App shell; not a refactor target without a second app. |
| `routeTree.gen.ts` | Generated; never hand-edit. |
| Long route files (`/_app/$workspaceSlug/members/{-$drawerSegment}/...`, `verify-email.tsx`, `$workspaceSlug.closed.tsx`) | Route files own URL/search/loader work; size is appropriate. |
| Domain wrappers (`ItemStatusBadge`, `GuestlistStatusBadge`, `BillingStatusBadge`, `WorkspaceAvatar`, all `*-empty-state.tsx` wrappers) | §15.3 pattern; intentional. |
| `members-list-table.tsx`, `roles-settings-table.tsx`, `members-list-toolbar.tsx`, `activity-filter-bar.tsx` | Storied; toolbar/table size is appropriate. Refactor only if a clear duplication emerges. |
| Module subfolder restructuring | No module exceeds the threshold that would justify breaking up `components/`. |
| Story-file naming case (`PascalCase` vs `kebab-case`) | Cosmetic; defer to a future cleanup phase. |
| New top-level `components/` subfolders (`detail/`, `dialog/`, `list/`) | Premature; the current six-folder layout absorbs the proposed helpers. |
| `packages/ui` extraction | Out of audit scope; see [ui-extraction-opportunities.md](ui-extraction-opportunities.md) §13. |
| Adding `@testing-library/react` or component tests | Forbidden by `apps/dashboard/CLAUDE.md` test policy. |
| Generic data-table abstraction over `useDataTable` | Already wrapped; further wrapping would obscure intent. |

---

## 14. Appendix — Candidate matrix

Full list of refactor candidates considered. Type: **PV** = page→view, **CS** = component split, **HE** = hook/model extraction, **SC** = shared dashboard component, **SR** = storyability refactor, **DC** = drawer-architecture cleanup, **FC** = form-architecture cleanup, **TS** = table/list standardization, **RC** = route/search-state cleanup, **NA** = no action.

Impact: H/M/L. Effort: S/M/L. Risk: H/M/L. Confidence: H/M/L.

| # | Candidate | Type | Impact | Effort | Risk | Confidence | PR size | Story update | Unit tests | MSW work | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Move 5 formatters out of `drawer-primitives.tsx` | HE | H | S | L | H | S | no | yes | no | §4.1; Phase A. |
| 2 | Extract shared `DrawerTabLink` | SC | H | S | L | H | S | yes (1 new) | no | no | §6.1; Phase A/C. |
| 3 | Split `workspace-activity-page` → page+view | PV | H | M | L | H | M | yes | no | optional | §5; Phase B. |
| 4 | Split `billing-settings-page` → page+view | PV | H | M | L | H | M | yes | no | optional | §5; Phase B. |
| 5 | Decompose `drawer-primitives.tsx` into 4 files | CS | H | M | M | M | M | yes (3 new) | no | no | §6.2; Phase C; defer if churn. |
| 6 | Split `custom-field-drawer.tsx` (helpers to lib + OptionsEditor sibling) | CS+HE | M | M | M | M | M | yes (1+ new) | yes | no | §4.2; Phase A/F. |
| 7 | Split `event-membership-dialogs.tsx` into 3 files | CS | M | S | L | H | S | yes (3 new) | no | no | §4.3; Phase F. |
| 8 | Split `members-list-page` → page+view | PV | M | M | M | M | M | yes | no | no | §5; Phase B. |
| 9 | Standardize URL filter state with `useSearchState` | RC | M | S | L | M | S | no | optional | no | §8.3; Phase E (conditional). |
| 10 | Split `event-general-settings-page` → page+view | PV | M | M | M | M | M | yes | no | no | §5; Phase B. |
| 11 | Split `plans-pricing-page` → page+view | PV | M | S | L | H | S | yes | no | no | §5; Phase B. |
| 12 | Split `billing-success-page` → page+view | PV | M | S | L | H | S | yes | no | no | §5; Phase B. |
| 13 | Split `roles-settings-page` → page+view | PV | M | M | M | M | M | yes | no | no | §5; Phase B. |
| 14 | Split `change-plan-modal-content.tsx` helpers to lib | HE | M | S | L | M | S | optional | yes | no | §4.4. |
| 15 | Split `role-detail-assigned-users-tab.tsx` columns + filters | CS+HE | M | M | M | M | M | optional | yes | no | §4.5. |
| 16 | Split `time-region-section.tsx` into field components | CS | M | M | M | M | M | optional | no | no | §4.6. |
| 17 | Prop-drive `member-detail-drawer.tsx` (drop `useMembersPageData` reach) | DC | M | M | M | M | M | yes (story decorator change) | no | no | §4.7; Phase C. |
| 18 | Split `invitation-detail-drawer.tsx` into shell + 2 tabs | CS | M | M | M | M | M | yes (2 new) | no | no | §4.8; Phase C. |
| 19 | Migrate `leave-workspace-dialog` to `ConfirmDialog` (after drawer split) | FC | M | S | L | H | S | no | no | no | §6.4; Phase C; depends on §6.2. |
| 20 | Optional: introduce `DetailDrawerFrame` | SC | L | M | M | M | M | yes | no | no | §6.3; only after Phase C. |
| 21 | Profile-form autosave decision | FC | L | S | L | M | S | no | optional | no | §7.1; requires UX intent confirmation. |
| 22 | Add stories for new sibling components (rolling) | SR | M | S | L | H | rolling | yes | no | sometimes | Phase F. |
| 23 | Story for `create-event-status-pill` (shell decorator) | SR | L | M | M | L | M | yes | no | no | §9; out-of-scope candidate. |
| 24 | Naming consistency (PascalCase vs kebab-case stories) | NA | L | L | L | M | — | yes | no | no | Cosmetic; defer. |
| 25 | New top-level `components/` subfolders | NA | — | — | — | — | — | — | — | — | Premature; §10. |

---

## 15. Methodology

Same five-pass approach as the previous audit ([§10](ui-extraction-opportunities.md#10-methodology-note)):

1. **Enumerated** all production `.tsx` files in `apps/dashboard/src/{routes,components,modules}` and `.ts` files in `lib/`, `modules/<x>/{lib,hooks,api}`. Used `wc -l` for LOC.
2. **Probed** GraphQL/api hook usage, router/context hook usage, react-hook-form usage, `DataTable` adoption, `SettingsPanel` adoption, drawer-primitives consumers, formatter consumers, large-file imports.
3. **Tagged** each large file by primary concern (container, view, drawer, form, table, dialog, lib).
4. **Clustered** by structural pattern (page+view, multi-component file, drawer family, form hook, formatter cluster).
5. **Prioritized** by Impact × Confidence ÷ Effort, with hard preference for refactors that unblock storyability or enable later refactors.

Counts reconciled against the previous audit's enumeration. No claim conflicts with [§7 ui-extraction-opportunities.md "Do not migrate yet"](ui-extraction-opportunities.md#7-future-app-considerations) or with [`apps/dashboard/CLAUDE.md`](../../apps/dashboard/CLAUDE.md) testing policy.

---

## 16. Implementation status (post-audit)

First implementation pass landed on **2026-05-26**. Four small refactors. `packages/ui` untouched. No drawer-primitives component decomposition. No page→view splits. No `custom-field-drawer` / `role-detail-assigned-users` / `time-region-section` splits. No `member-detail-drawer` prop-drive. No `useSearchState`. No `leave-workspace-dialog` migration. No admin/external/auth-bundle work.

### Landed

| Batch | Commit | Recommendation | Summary |
|---|---|---|---|
| A | `01518aec` | §6.1 | Shared [`DrawerTabLink`](../../apps/dashboard/src/components/drawer/drawer-tab-link.tsx) + colocated story. Adopted in member-detail-drawer, role-detail-drawer (`variant="tab"`), and invitation-detail-drawer. ARIA + visual treatments preserved per call site via `variant`. |
| B | `1e2e7ab7` | §4.1 | Five pure formatters moved out of [`drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) into domain-appropriate lib files with 18 new test cases: `formatAbsoluteDate` → [`lib/format-date.ts`](../../apps/dashboard/src/lib/format-date.ts); `eventSwatchClassName`, `formatEventDateLabel` → [`events/lib/format-event-display.ts`](../../apps/dashboard/src/modules/events/lib/format-event-display.ts); `formatRelativeInviteTime` → [`members/lib/format-invite.ts`](../../apps/dashboard/src/modules/workspaces/members/lib/format-invite.ts); `getWorkspaceRoleDescription` → [`roles/lib/role-display.ts`](../../apps/dashboard/src/modules/workspaces/roles/lib/role-display.ts). Six consumer imports updated; no behavior change. |
| C | `a0500a15` | §4.3 | [`event-membership-dialogs.tsx`](../../apps/dashboard/src/modules/events/components/) (586 LOC) split into 3 dialog files + `event-membership-role-select-field.tsx` + `events/lib/event-membership-display.ts` (with 3 unit tests). Single consumer (`event-members-view.tsx`) imports the three dialogs from their new paths. |
| D | `77f6faa2` | §4.4 | Six pure display helpers moved out of [`change-plan-modal-content.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/change-plan-modal-content.tsx) into [`billing/lib/change-plan-modal-display.ts`](../../apps/dashboard/src/modules/workspaces/billing/lib/change-plan-modal-display.ts) with 17 unit tests. `intervalLabel` and `flowNoteKey` re-exported from the content file so `change-plan-modal.tsx` keeps its existing import path. |

### Deferred (unchanged)

- **Decompose `drawer-primitives.tsx` further** — `MemberDrawerHeader`, `DangerZone`, `DrawerSection`, etc. still co-located. Unlocks story coverage but is medium-risk. [§6.2]
- **Page→view splits** — `workspace-activity-page`, `billing-settings-page`, `plans-pricing-page`, `billing-success-page`, `event-general-settings-page`, `members-list-page`, `roles-settings-page`. [§5]
- **Split `custom-field-drawer.tsx` (779 LOC)** — extract helpers to `guestlists/lib/custom-field-form.ts`, split sibling subcomponents. [§4.2]
- **Split `role-detail-assigned-users-tab.tsx` (497 LOC)** — extract column defs + filter state. [§4.5]
- **Split `time-region-section.tsx` (481 LOC)** — extract field components. [§4.6]
- **Prop-drive `member-detail-drawer`** — drop the `useMembersPageData` reach so stories don't need `MembersPageProvider`. [§4.7]
- **Introduce `DetailDrawerFrame`** — only after the drawer-primitives split. [§6.3]
- **Introduce `useSearchState`** — only if 3+ pages still duplicate filter↔URL plumbing after Phase B splits. [§8.3]
- **Migrate `leave-workspace-dialog` to `ConfirmDialog`** — blocked on drawer-primitives split. [§6.4]
- **Admin / external / auth-bundle promotion** — `defer-until-admin-or-external` per the previous audit ([ui-extraction-opportunities.md §7](ui-extraction-opportunities.md#7-future-app-considerations)).

### Verification (initial pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0; 4 strict subfolders 100%)
- `pnpm typecheck` — PASS (12/12)
- `pnpm lint` — PASS (12/12)
- `pnpm test` — PASS (134 files / 741 tests; +6 files / +38 tests vs baseline)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (119 files / 468 tests; +1 file / +4 tests vs baseline)

---

## 17. Extended implementation pass (post-audit)

Second implementation pass landed on **2026-05-26**. Five commits: four page→view splits plus the full drawer-primitives decomposition. `packages/ui` untouched. No deferred work started.

### Landed

| Batch | Commit | Recommendation | Summary |
|---|---|---|---|
| B1 | `c3997c8e` | §5 | `plans-pricing-page.tsx` (188 LOC) split into page + view. New [`PlansPricingView.stories.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/PlansPricingView.stories.tsx) covers `FreeWorkspace`, `ProYearly`, `MonthlyToggle`, `Enterprise`. |
| B2 | `63020c88` | §5 | `billing-success-page.tsx` (107 LOC) split into page + view. The view dispatches confirmed/pending/timeout via a discriminated `status` prop. New [`BillingSuccessView.stories.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/BillingSuccessView.stories.tsx) covers all three states. |
| B3 | `a19f8d53` | §5 | `workspace-activity-page.tsx` (340 LOC) split into page + view. The container keeps `useWorkspaceActivity`, `useWorkspaceMembers`, `useRoles`, and the actor/group/chip derivations plus the page-local helpers. New [`WorkspaceActivityView.stories.tsx`](../../apps/dashboard/src/modules/workspaces/activity/components/WorkspaceActivityView.stories.tsx) covers `Empty`, `Loading`, `FilteredEmpty`, `WithError`, `InvalidDateRange`. |
| B4 | `4d5b0c98` | §5 | `billing-settings-page.tsx` (296 LOC) split into page + view. Container keeps 5 GraphQL hooks, portal/reactivate mutations, banner classification, permissions, and intent resolvers. New [`BillingSettingsView.stories.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/BillingSettingsView.stories.tsx) covers `ProActive`, `FreePlan`, `PastDue`, `Canceling`, `ReadOnly`. |
| C | `a8e4874c` | §6.2 | `drawer-primitives.tsx` (401 LOC) decomposed into four sibling files: [`drawer-section.tsx`](../../apps/dashboard/src/components/drawer/drawer-section.tsx) (generic surfaces), [`member-drawer-header.tsx`](../../apps/dashboard/src/components/drawer/member-drawer-header.tsx), [`member-drawer-status.tsx`](../../apps/dashboard/src/components/drawer/member-drawer-status.tsx), [`member-drawer-role-card.tsx`](../../apps/dashboard/src/components/drawer/member-drawer-role-card.tsx). The original file is now a compatibility re-export hub so the 10+ consumers keep their current import paths. Adds [`MemberDrawerStatus.stories.tsx`](../../apps/dashboard/src/components/drawer/MemberDrawerStatus.stories.tsx). |

### Skipped / deferred

- **Story coverage for the broader drawer pieces (`DrawerSection`, `PropertyRows`, `MemberDrawerHeader`, `DrawerRoleCard`)** — those components require app-context decorators and/or domain fixtures; rolled into the future storyability follow-up rather than added piecemeal here.
- **`members-list-page` / `roles-settings-page` page→view splits** — out of this run's scope (page→view candidates were the four billing/activity ones).
- **`event-general-settings-page` split** — out of this run's scope.
- **`custom-field-drawer`, `role-detail-assigned-users`, `time-region-section` splits** — out of scope.
- **`member-detail-drawer` prop-drive, `useSearchState`, `leave-workspace-dialog` migration** — out of scope.
- **Admin / external / auth-bundle work** — `defer-until-admin-or-external`.

### Verification (extended pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0; 4 strict subfolders 100%)
- `pnpm typecheck` — PASS (12/12)
- `pnpm lint` — PASS (12/12)
- `pnpm test` (dashboard) — PASS (134 files / 741 tests; unchanged vs initial pass — no new unit tests in this pass, only stories)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (124 files / 487 tests; +5 files / +19 tests vs initial pass)

---

## 18. Broad improvement sweep (post-extended-pass)

Third implementation pass landed on **2026-05-26**. Six commits — drawer story coverage, three page→view splits, and a deferred batch table. `packages/ui` boundary re-audited and confirmed to still hold: no new candidates meet the threshold.

### Landed

| Batch | Commit | Recommendation | Summary |
|---|---|---|---|
| A | `a92524d8` | §6.2 follow-up | Story coverage for the drawer split files: `DrawerSection.stories.tsx` (covers DrawerSection, PropertyRows, CompactSelect, DangerZone, DestructiveConfirmationDialogContent), `MemberDrawerHeader.stories.tsx` (Active, Self, PendingInvite, LongName), `MemberDrawerRoleCard.stories.tsx` (Default, Disabled, Busy, EventAccessAllEvents). |
| C | `3c6ec2bc` | §5 | `members-list-page.tsx` split into page + view + 5-variant story (Default, Empty, Loading, FilteredNoResults, ReadOnly). View receives resolved props; `useDataTable` (UI hook, not GraphQL) stays inside the view. Page wraps view in `MembersPageProvider`. |
| D | `d1d86b41` | §5 | `roles-settings-page.tsx` split into page + view + 6-variant story (Default, Loading, EmptyCustomRoles, FilteredNoResults, ReadOnly, WithError). Container keeps filter state (scope/search/type/sort), GraphQL hooks, and the `matchesSearch` / `compareRoles` helpers. |
| E | `87c56103` | §5 | `event-general-settings-page.tsx` (416 LOC) split into page + view + 5-variant story (Default, Saving, Saved, ReadOnly, Archived). Container keeps `useActiveEvent` + `useEventSettingsForm`; view's `formState` prop is typed as `ReturnType<typeof useEventSettingsForm>`. Story uses a small wrapper that calls `useForm` and mocks autosave-state slots. |

### Skipped / deferred (with reasons)

- **Batch B — `leave-workspace-dialog` migration to `ConfirmDialog`:** Skipped. `DestructiveConfirmationDialogContent` has a distinct visual identity (custom 420px width, 11px rounding, soft shadow, internal `px-[18px]` padding, `gap-0`) that differs from `ConfirmDialog`'s standard chrome (`gap-5 p-5 sm:max-w-md rounded-xl`). Migrating would change the destructive dialog's intentional visual treatment — a behavior change per the hard-stop rules.
- **Batch F — `custom-field-drawer.tsx` split (779 LOC):** Deferred. Splitting requires moving 11 pure helpers + 2 internal type aliases (`FieldDraft`, `FieldErrors`) to `guestlists/lib/custom-field-form.ts` with unit tests, plus extracting `OptionsEditor` / `OptionRow` to a sibling. The work is mechanical but large; carrying it inside this sweep would expand the diff substantially.
- **Batch G — `role-detail-assigned-users-tab.tsx` (497 LOC):** Deferred. Similar shape to Batch F — needs column-defs and filter-state extraction with row-model unit tests. Worth a dedicated pass.
- **Batch H — `time-region-section.tsx` (481 LOC):** Deferred. Section is form-state heavy; field-component extraction needs care to preserve existing story coverage. Worth a dedicated pass.
- **Batch I — `useSearchState` standardization:** Skipped. After Batches C and D, the URL-synced filter pattern that remains is concentrated in route files (which own URL parsing + `navigate({ search })`), not in the page containers. The shared abstraction would need many type parameters per route. Re-evaluate after `members-list` / `roles-settings` / `events-index` / `workspace-activity` routes accumulate a clearer common shape.

### packages/ui boundary

Re-audited at the start of this pass. Findings:

- 7 dashboard components have no i18n/router/GraphQL/context imports: `drawer-primitives` (re-export hub), `danger-action-button`, `form` (wraps `useFormErrorHandlers`), `dashboard-sidebar` (app shell), `url-slug-preview`, `workspace-avatar`, `unfinished-route-state`.
- None meet the promotion threshold:
  - `danger-action-button`: 2 dashboard call sites, no second-app demand.
  - `url-slug-preview`: 2 dashboard call sites, "promote at 3rd consumer" per [ui-extraction-opportunities §12](ui-extraction-opportunities.md#12-target-api-sketches-deferred-candidates).
  - `workspace-avatar`: takes workspace shape (domain-coupled).
  - `form`, `unfinished-route-state`, `dashboard-sidebar`: depend on dashboard-internal helpers.
  - `drawer-primitives`: re-export hub by design.

**The boundary holds.** No `packages/ui` work in this pass.

### Verification (sweep pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0; 4 strict subfolders 100% covered)
- `pnpm typecheck` — PASS (12/12 packages)
- `pnpm lint` — PASS (12/12 packages)
- `pnpm test` (dashboard) — PASS (134 files / 741 tests; unchanged — no new unit tests, only stories)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (130 files / 518 tests; +6 files / +31 stories vs extended pass)

### Remaining deferred work

- `custom-field-drawer.tsx` (779 LOC) — helper move + sibling-component extract
- `role-detail-assigned-users-tab.tsx` (497 LOC) — column-defs + filter-state extract
- `time-region-section.tsx` (481 LOC) — field-component extract
- `member-detail-drawer` prop-drive (drop `useMembersPageData` reach)
- `leave-workspace-dialog` migration to `ConfirmDialog` (only if the destructive chrome is harmonized first)
- Story coverage for the larger split components if route/event/MSW setup justifies the cost
- Admin / external / auth-bundle promotion

---

## 19. Architecture quality sweep (post-broad-improvement)

Fourth implementation pass landed on **2026-05-26**. Architecture audit across route/search-state, GraphQL boundary, form/model extraction, error/loading/empty consistency, a11y/i18n, and dead code. Three commits landed; the rest of the dimensions surfaced no safe, low-risk fixes.

### Landed

| Batch | Commit | Recommendation | Summary |
|---|---|---|---|
| G | `6336521c` | dead-code cleanup | Removed [`drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/) compatibility re-export hub. Eight consumers updated to import directly from the per-concern files (`drawer-section`, `member-drawer-header`, `member-drawer-role-card`, `member-drawer-status`). The hub had served its purpose during the split; it is no longer load-bearing. |
| C | `cb17cdc0` | §4.2 | `custom-field-drawer.tsx` (779 LOC) helpers extracted to [`guestlists/lib/custom-field-form.ts`](../../apps/dashboard/src/modules/guestlists/lib/custom-field-form.ts) with 24 unit tests. Drawer drops to 609 LOC. Moved: `FieldDraft`, `FieldErrors` types; pure helpers `emptyFieldDraft`, `fieldToDraft`, `draftToCreateInput`, `draftToUpdateInput`, `optionsInput`, `validateFieldDraft`, `mapFieldError`, `stringifyDefaultValue`, `nullableTrim`, `fieldTypeLabel`, `defaultValuePlaceholder`. `custom-fields-tab.tsx` updates its `fieldTypeLabel` import to the new lib. No behavior change. |

### Audit dimensions that yielded nothing actionable

- **Route/search-state consistency:** existing pattern is healthy. Each module owns a local `*-search.ts` lib with `parse*` helpers and Vitest coverage (`account-dialog-search`, `event-list-search`, `members-list-search`). After the recent page→view splits, the remaining URL/navigate plumbing lives in route files where it belongs. No safe duplication merge surfaces.
- **GraphQL hook boundary:** `*-view.tsx` and `*-page.tsx` files do **not** import raw urql `useQuery` / `useMutation`. All API access flows through module `api/use-*.ts` hooks. Healthy.
- **Error/loading/empty consistency:** spot-checked 30+ consumers of `AlertMessage`, `EmptyStateCard`, `PendingState`, `ErrorState`. No custom error/empty/loading markup that should be using the primitives surfaced.
- **Accessibility:** icon-only buttons in the modules already pair `aria-hidden="true"` on icons with `aria-label` on the trigger, or the button text content carries the label. No missing-`type="button"` violations on raw `<button>` elements.
- **i18n:** no obvious user-facing hard-coded strings in `apps/dashboard/src/components/{drawer,form,data-display}`. Most `>Text</` matches inside components either pass through `t(...)` or are computed labels.

### packages/ui boundary

Re-audited at the start of this pass. Confirmed unchanged from prior re-audit: **no new candidates meet the threshold; the boundary still holds.** `packages/ui` untouched.

### Verification (sweep pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0; 4 strict subfolders 100% covered)
- `pnpm typecheck` — PASS (12/12 packages)
- `pnpm lint` — PASS (12/12 packages)
- `pnpm test` (dashboard) — PASS (**135 files / 765 tests**; +1 file / +24 tests for `custom-field-form.test.ts`)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (130 files / 518 tests; unchanged — no new stories this pass)

### Remaining deferred work after this pass

- `custom-field-drawer.tsx` sibling-component extract (now 609 LOC after helpers moved out) — `OptionsEditor` / `OptionRow` / `FieldControl` / `SwitchRow` still inside.
- `role-detail-assigned-users-tab.tsx` (497 LOC) — column-defs + filter-state extract.
- `time-region-section.tsx` (481 LOC) — field-component extract.
- `member-detail-drawer` prop-drive (drop `useMembersPageData` reach).
- `leave-workspace-dialog` migration to `ConfirmDialog` (only if destructive-chrome variant is harmonized first).
- Admin / external / auth-bundle promotion.

## 20. Large-file split + react-hook-form migration (post-quality)

Fifth implementation pass landed on **2026-05-26**. The three large files identified in §19's deferred list got split, and the two guestlist forms (`custom-field-drawer.tsx`, `guestlist-detail-panel.tsx`) were migrated off `useState`-backed drafts onto `react-hook-form`. The previously deferred `LabeledField` extraction was discarded in favor of the canonical RHF pattern (`useForm` + `Controller` + design-system `Field` / `FieldLabel` / `FieldError`).

### Landed

| Batch | Commit | Recommendation | Summary |
|---|---|---|---|
| B-roles | `f2681879` | §19 deferred | `role-detail-assigned-users-tab.tsx` split. Three assignment-row components (`AssignedMemberRow`, `AssignedInvitationRow`, `AssignedEventMembershipRow`) moved to [`role-detail-assignment-rows.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/role-detail-assignment-rows.tsx). The assign-user dialog moved to [`role-assign-user-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/roles/components/role-assign-user-dialog.tsx). Parent tab: 497 → 170 LOC. |
| B-timeregion | `3d1b96aa` | §19 deferred | `time-region-section.tsx` split. Three Controllers (`TimeRegionTimezoneField`, `TimeRegionLocaleField`, `TimeRegionStartOfWeekField`) plus the inline `TimeRegionPreferenceRow` shell and `PreferenceStatus` renderer moved to [`time-region-fields.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/time-region-fields.tsx). The pure `composeDescribedBy` helper extracted to [`lib/aria.ts`](../../apps/dashboard/src/lib/aria.ts) with four unit tests. Parent section: 481 → 61 LOC. |
| C-drawer | `f8f56532` | §19 deferred / RHF | `custom-field-drawer.tsx` split + RHF migration. `OptionsEditor` + `OptionRow` extracted to [`custom-field-options-editor.tsx`](../../apps/dashboard/src/modules/guestlists/components/custom-field-options-editor.tsx) so DnD-Kit stays self-contained. Drawer body migrated from `useState<FieldDraft>` + manual `validateFieldDraft` + manual `mapFieldError` to `useForm` + `Controller` + `Field`/`FieldLabel`/`FieldError` (from `@runsheet/ui/components/ui/field`). Added [`fieldDraftResolver`](../../apps/dashboard/src/modules/guestlists/lib/custom-field-form.ts) (wraps the existing validator) and [`applyFieldErrorsToForm`](../../apps/dashboard/src/modules/guestlists/lib/custom-field-form.ts) (server-error → RHF `setError` adapter). Drawer body: 609 → 351 LOC. +6 helper tests. |
| C-panel | `25c48c30` | RHF | `guestlist-detail-panel.tsx` migrated to RHF. Draft / validation / server-error helpers extracted to [`guestlist-detail-form.ts`](../../apps/dashboard/src/modules/guestlists/lib/guestlist-detail-form.ts) (matches the custom-field-form pattern), with `guestlistDraftResolver` + `applyGuestlistErrorsToForm`. Name → slug + codePrefix auto-sync (create mode) now runs in a `useWatch` effect; manual codePrefix edits still freeze the sync via the existing `codePrefixEdited` flag. Inline `FieldControl` wrapper removed — fields use `Field` / `FieldLabel` / `FieldError` / `FieldDescription` directly. +24 helper tests. |

### Why migrate to react-hook-form

Reviewer feedback during the previous attempt at a shared `LabeledField` wrapper: every dashboard form should use `react-hook-form`. The two guestlist forms were the last imperative-state holdouts. Migration keeps the validator and server-error mapping (both tested) and only swaps the orchestration layer.

### packages/ui boundary

Re-audited at the start of this pass. Confirmed unchanged: **no new candidates meet the threshold; the boundary still holds.** `packages/ui` untouched.

### Verification (sweep pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0; 4 strict subfolders 100% covered)
- `pnpm typecheck` — PASS (12/12 packages)
- `pnpm lint` — PASS (12/12 packages)
- `pnpm --filter @runsheet/dashboard test` — PASS (**137 files / 795 tests**; +2 files / +30 tests for the new `aria.test.ts`, `guestlist-detail-form.test.ts`, and RHF-helper coverage added to `custom-field-form.test.ts`)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (130 files / 518 tests; unchanged — split components are rendered transitively by existing parent stories)

### Remaining deferred work after this pass

- `member-detail-drawer` prop-drive (drop `useMembersPageData` reach).
- `leave-workspace-dialog` migration to `ConfirmDialog` (only if destructive-chrome variant is harmonized first).
- Admin / external / auth-bundle promotion.
- Migrate the remaining imperative-state forms (if any surface beyond the two guestlist ones) to `react-hook-form` on the same pattern as `fieldDraftResolver` + `applyFieldErrorsToForm`.

## 21. Targeted hardening sweep (post-rhf-migration)

Sixth implementation pass landed on **2026-05-26**. Focused on the two residual risks called out in the stabilization review of §20: missing edge-case coverage on the new RHF helpers, and the `useSaveStatus` naming smell. No backend, API, schema, or `packages/ui` changes.

### Landed

| Batch | Commit | Recommendation | Summary |
|---|---|---|---|
| A | `e3d3c34c` | test gaps from §20 stabilization | +10 unit tests across `custom-field-form.test.ts` and `guestlist-detail-form.test.ts`. Adds: SELECT round-trip (`fieldToDraft` → `draftToCreateInput`/`draftToUpdateInput`), the `validateFieldDraft` defaultValue/duplicate-label/blank-label branches, the `mapFieldError.defaultValue` branch, the required/sticky carry-through, color/round-trip coverage on the guestlist lib. Now 137 files / 805 dashboard tests. |
| E | `786d0978` | §20 stabilization smell | Rename `useSaveStatus` → `getSaveStatus` in [`time-region-fields.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/time-region-fields.tsx). The helper doesn't call any hooks; dropping the `use` prefix removes the misleading rules-of-hooks load. |
| C | `89e57a16` | §20 deferred (panel split) | Extract the panel's color-swatch + name + prefix-badge + status-badge + custom-fields-count header to a pure presentational sibling [`guestlist-detail-header.tsx`](../../apps/dashboard/src/modules/guestlists/components/guestlist-detail-header.tsx). Parent panel: 613 → 580 LOC. Header takes only primitives + a guestlist record — no form, no router, no GraphQL. |
| C-stories | `b829cb80` | story coverage | Add five `GuestlistDetailHeader` stories (active / archived / new / many fields / custom color). Now 131 files / 523 dashboard stories. |

### Audit dimensions that yielded nothing actionable

- **Further drawer split:** `custom-field-drawer.tsx` is 351 LOC and each Controller is self-contained. Additional extraction (e.g., `DefaultValueControl`, `FieldTypeControl`) would fragment the file into many tiny siblings without improving readability. Skip.
- **Footer / details-tab extract from the panel:** the footer has ~13 distinct dependencies (form, dirty flags, archive/restore callbacks, error handler) — extracting it would just move the complexity, not reduce it. Same for the details tab content (heavy form coupling). Skip.
- **Role assigned-users continuation:** the tab is already 170 LOC after the previous split. No remaining mechanical wins.
- **Member detail drawer prop-drive:** would touch the page context, the drawer, multiple tab files, and the row model. Larger scope than this pass allows; matches the §20 deferral.
- **`item-detail-panel.tsx` RHF migration:** identified as the last imperative-state form (`useState<ItemDraft>` + `useState<baselineDraft>`). Deferred — would mirror the two guestlist migrations but is its own batch.

### packages/ui boundary

Re-audited at the start of this pass. Confirmed unchanged: **no new candidates meet the threshold; the boundary still holds.** `packages/ui` untouched.

### Verification (sweep pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0; 4 strict subfolders 100% covered)
- `pnpm typecheck` — PASS (12/12 packages)
- `pnpm lint` — PASS (12/12 packages)
- `pnpm test` — PASS (**137 files / 805 dashboard tests**; +10 from this pass)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (**131 files / 523 stories**; +1 file / +5 stories)

### Remaining deferred work after this pass

- `member-detail-drawer` prop-drive (drop `useMembersPageData` reach).
- `leave-workspace-dialog` migration to `ConfirmDialog` (only if destructive-chrome variant is harmonized first).
- Admin / external / auth-bundle promotion.
- `item-detail-panel.tsx` RHF migration (last imperative-state form; mirror the two guestlist migrations).
- Optional further panel split: details-tab content into a `GuestlistDetailFields` subcomponent if the form-coupling can be threaded cleanly.

## 22. Items RHF migration (post-hardening)

Seventh implementation pass landed on **2026-05-26**. Closes the last imperative-state form identified by §21's deferred list. No backend, API, schema, or `packages/ui` changes.

### Landed

| Batch | Commit | Recommendation | Summary |
|---|---|---|---|
| Phase A | `c129eead` | §21 deferred (RHF) | Add the RHF adapter layer for items: [`item-detail-form.ts`](../../apps/dashboard/src/modules/items/lib/item-detail-form.ts) with `validateItemDraft` (name-required guard), `mapItemError` (preserves the original catch-all root-error behavior), `itemDraftResolver`, and `applyItemErrorsToForm`. +10 unit tests. |
| Phase B | `615021fd` | §21 deferred (RHF) | Migrate [`item-detail-panel.tsx`](../../apps/dashboard/src/modules/items/components/item-detail-panel.tsx) off `useState<ItemDraft>` + `baselineDraft` + `nameError` + `formError` + `saving` onto `useForm` + the shared `Form` wrapper. Quantity-limit validation stays in `onSubmit` so it can still switch the tab to `rules` on create-mode failure. After a successful edit-mode update, `form.reset(values)` rebases the dirty baseline immediately. `ItemDetailsForm` rewires its five fields to `Controller` and takes a single `control` prop instead of `draft`/`onDraftChange`. Stories for the form were rewired to a `useForm`-backed wrapper. Dead-code cleanup: `itemDraftsEqual` + `orderedIdsEqual` removed from `item-settings-model.ts` (no production consumer; RHF's `isDirty` covers it). |

### Behavior preservation notes

- **Name validation:** unchanged — required-on-submit, message routed to the `name` field error via the resolver.
- **Quantity-limit validation:** unchanged — only enforced in create mode, still routes failure to a root error + `setTab("rules")`. The Rules tab remains a placeholder; the validation is defensive and matches the backend refinement.
- **Server errors:** every failure still surfaces as `items.errors.unknown` on the root (no code/path mapping was implemented previously, so the migration does not introduce one). The Form wrapper renders the root error via `AlertMessage` at the top of the form, matching the position used by the migrated guestlist forms (previously this was an inline banner inside the tab content).
- **Dirty / submit / cancel:** `form.formState.isDirty` replaces the explicit `baselineDraft` comparison. Cancel in create mode still calls `onCancelCreate`; cancel in edit mode calls `form.reset(initialDraft)`.
- **Selected item switching:** `initialDraft` useMemo → `form.reset(initialDraft)` effect (matches the pattern used by `guestlist-detail-panel`).
- **Archive / restore:** unchanged — the buttons remain in the footer, callbacks identical, disabled rules use `isSubmitting` in place of the old `saving` state.
- **Stories:** `ItemDetailsForm.stories.tsx` rewritten to wrap the form in a `useForm` provider so the existing `Default` / `Disabled` / `WithValidationError` / `LongContent` / `EditedName` stories all still render. Play test (typing a new name) unchanged.

### packages/ui boundary

Untouched. No new candidates surface from items domain (the form's `FieldControl` is dashboard-specific compact styling).

### Verification (sweep pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0)
- `pnpm typecheck` — PASS (12/12)
- `pnpm lint` — PASS (12/12)
- `pnpm test` — PASS (**138 files / 815 dashboard tests**; +1 file / +10 tests)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (**131 files / 523 stories**; unchanged — `ItemDetailsForm` stories rewired but story count preserved)

### Remaining deferred work after this pass

- `leave-workspace-dialog` migration to `ConfirmDialog` (only if destructive-chrome variant is harmonized first).
- Admin / external / auth-bundle promotion.
- Path-based server error mapping for items (`CONFLICT.name` → friendlier duplicate-name copy) — currently every failure surfaces as the generic `items.errors.unknown` root error. Mirrors the previous behavior; would require deciding on the copy with product.

## 23. Member drawer prop-drive (post-items)

Eighth implementation pass landed on **2026-05-26**. Closes the long-standing `member-detail-drawer` context-coupling item from §21's deferred list. No backend, API, schema, or `packages/ui` changes.

### Data flow before → after

Before:
- Route built `<MembersDrawer>` and passed it as a `drawer: ReactNode` prop to `MembersListPage`.
- `MembersListPage` wrapped the page in `<MembersPageProvider>` carrying `{members, invitations, refetchAll}`.
- `MemberDrawerFrame`, `MemberDetailsTab`, `MemberActivityTab`, and `InvitationDrawerFrame` (and one nested `InvitationDetailsTab`) called `useMembersPageData()` to look up their member/invitation/refetch dependencies through the provider.

After:
- Route hands `MembersListPage` a typed `drawer` config (drawerRoute + open flags + onClose + onInvitationReplaced).
- `MembersListPage` fetches `members`/`invitations` once via `useWorkspaceMembers`, computes `activeOwnerCount`, resolves the selected member, and renders either `MemberDrawerFrame` or `InvitationDrawerFrame` directly — passing each what it needs as explicit props.
- `MembersPageProvider` and `useMembersPageData` are deleted.

### Components no longer using context

- `MemberDetailsTab` — takes `member`, `activeOwnerCount`, `onSuccess`.
- `MemberActivityTab` — takes `members`, `invitations`.
- `MemberEventAccessCard` — was already prop-driven; its `Member` typedef now imports `WorkspaceMemberDetail` directly.
- `MemberDrawerFrame` — takes `member`, `members`, `invitations`, `activeOwnerCount`, `onRefetch`. The not-found alert that used to live on `MemberDetailsTab` consolidates here (where the lookup happens).
- `InvitationDrawerFrame` — takes `invitations`, `onRefetch`. Inner `InvitationDetailsTab` + `DrawerInvitationEventAccess` typedefs switch to `WorkspaceInvitationRow`.

### Provider

Removed. `members-page-context.tsx` is deleted; no consumers remained after the refactor.

### Stories

- `MembersListView.stories.tsx` — drops the `MembersPageProvider` decorator (drawer was already passed as `null` in stories).
- `MemberDetailDrawer.stories.tsx` — drops the provider; passes `member`, `members`, `invitations`, `activeOwnerCount`, `onRefetch` directly. `MemberNotFound` now sets `member: null`.
- `MemberDetailsTab.stories.tsx` — drops the provider; passes `member`, `activeOwnerCount`, `onSuccess`. The `MemberNotFound` variant moved to the drawer story (where the not-found UI lives now).
- `MemberActivityTab.stories.tsx` — drops the provider; passes `members`, `invitations`.
- `MemberEventAccessCard.stories.tsx` — drops the unused provider decorator.

### packages/ui boundary

Untouched.

### Verification (sweep pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0)
- `pnpm typecheck` — PASS (12/12)
- `pnpm lint` — PASS (12/12)
- `pnpm test` — PASS (138 files / 815 dashboard tests; unchanged — no helper logic changed)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (131 files / 522 stories; -1 because the `MemberNotFound` MemberDetailsTab story moved to the drawer story, where the not-found UI lives after the refactor)

### Remaining deferred work after this pass

- Admin / external / auth-bundle promotion.

## 24. ConfirmDialog migration + items error mapping (post-member-drawer)

Ninth implementation pass landed on **2026-05-26**. Closes the two remaining items from §23's deferred list. No backend, API, schema, or `packages/ui` changes.

### Landed

| Batch | Commit | Recommendation | Summary |
|---|---|---|---|
| 1 | `80d8c1de` | §23 deferred | `leave-workspace-dialog` migrated from the dashboard-local `DestructiveConfirmationDialogContent` inside an outer `<Dialog>` to the shared `ConfirmDialog` primitive (`@runsheet/ui/components/feedback/confirm-dialog`). The workspace entity card (avatar + name + slug) renders in the `children` slot so the visual confirmation is preserved. Confirming spinner now goes through `ConfirmDialog`'s `confirming` prop; the error path now renders inline (`role="alert"`) instead of `sr-only`, giving sighted users the same feedback screen readers had. |
| 2 | `b3898988` | §23 deferred | Path-based server error mapping for items. `mapItemError` now routes `CONFLICT` → `{ name: t("items.errors.duplicateItemName") }` (the items API only enforces uniqueness on `name`, so any conflict is unambiguously a duplicate-name error) and `INVALID_INPUT.name` → `{ name: t("items.validation.nameRequired") }`. Other errors still fall back to the generic root `items.errors.unknown`. New i18n key `items.errors.duplicateItemName` mirrors the existing `guestlists.errors.duplicateGuestlistName` copy. +2 unit tests cover the new mappings. |

### Notes on the leave-workspace migration

- Other consumers of `DestructiveConfirmationDialogContent` (member-remove inside the details tab, custom-field archive inside the drawer) stay on the local helper for now. Their entity-card pattern is shared with the surrounding drawer chrome and consolidating both onto `ConfirmDialog` would require either dropping the entity card or duplicating the card markup at every call site. Deferred to a future destructive-chrome harmonization.
- The migration changes the dialog's visual layout slightly (ConfirmDialog uses its own header/footer styling), but the destructive-tone button, cancel-on-loading guard, and content order are unchanged.

### packages/ui boundary

Untouched. `ConfirmDialog` already shipped from `@runsheet/ui` with a destructive `tone` — no UI primitive changes were needed.

### Verification (sweep pass)

- `pnpm check:storybook-boundaries` — PASS
- `pnpm check:storybook-coverage` — PASS (exit 0)
- `pnpm typecheck` — PASS (12/12)
- `pnpm lint` — PASS (12/12)
- `pnpm test` — PASS (138 files / **817 dashboard tests**; +2 from the new mapItemError cases)
- `pnpm --filter @runsheet/dashboard storybook:test` — PASS (131 files / 522 stories; unchanged — leave-workspace dialog has no dedicated story and the in-flow dialogs render conditionally inside member-drawer parent stories)

### Remaining deferred work after this pass

- Admin / external / auth-bundle promotion.
- Optional destructive-chrome harmonization: migrate the remaining `DestructiveConfirmationDialogContent` consumers (member-remove, custom-field archive) onto `ConfirmDialog` or decide whether the entity-card pattern stays as a dashboard-local variant.
