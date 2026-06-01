# UI Extraction & Deduplication Opportunities

A strategic audit of the dashboard + `packages/ui` component surface after the Phase 7 frontend migration cleanup (commit `d896496d`). Identifies repeated patterns, classifies every in-scope component into one of nine action buckets, and surfaces the next safe PRs.

This is a planning document. **No code is changed by writing it.** Methodology is recorded in [`/Users/gijs/.claude/plans/starting-phase-7-cleanup-sorted-simon.md`](/Users/gijs/.claude/plans/starting-phase-7-cleanup-sorted-simon.md) and follows that plan's five-pass workflow (enumerate → probe → tag → cluster → bucket-and-prioritize).

## 1. Executive summary

**Enumerated:** 181 in-scope `.tsx` files — 15 cross-cutting dashboard components, 154 module components (concentrated in `workspaces/` 69, `events/` 39), and 12 strict-coverage primitives in `packages/ui`.

**Story coverage:** 108 of 181 (60%) have a colocated Storybook story (PascalCase or kebab-case sibling). Including all 12 ui primitives and the majority of post-hardening dashboard components.

**Headline finding:** Post-Phase-7, the dashboard surface is in good shape. The five primitives in `packages/ui/src/components/feedback/` and `data-display/` (`AlertMessage`, `ConfirmDialog`, `EmptyStateCard`, `ErrorState`, `StatusBadge`) are doing the heavy lifting they were designed for. Banners, status badges, and empty states are correctly wrapped per migration plan §15.3. **There are no high-confidence direct extraction candidates** for `packages/ui` right now — the actionable work is dashboard-internal standardization plus adopting existing primitives in dialogs that haven't been migrated yet.

| Bucket | Count | Timing | Highlight |
|--------|-------|--------|-----------|
| `merge-in-dashboard` | 4 | now | 2 confirm dialogs to migrate to `ConfirmDialog`; 2 dialogs sharing a `UrlPreviewRow` helper |
| `standardize-dashboard-pattern` | 2 | now | `dangerActionButtonClassName` duplicated across 2 danger-zone sections |
| `defer-until-drawer-stabilizes` | 2 | after-drawer | `drawer-primitives.tsx` and `leave-workspace-dialog` per §15.10 |
| `defer-until-admin-or-external` | 7 | after-admin-ext | Auth surface (6 files) + `SectionPill` (Meta-pill candidate) |
| `move-existing-to-ui` | 0 | — | None ready |
| `create-new-ui-primitive` | 0 | — | None ready |
| `split-ui-primitive-plus-dashboard-wrapper` | 0 | — | None ready |
| `no-action` | 1 | — | `create-event-status-pill` (shell-decorator blocker per storybook-hardening §6.2) |
| `stay` | 165 | — | Correctly placed; either ui primitives, domain wrappers per §15.3, or app-shell infrastructure |

The "0" rows in the three direct-ui buckets are not a sign of incomplete analysis — they reflect that the migration plan already extracted the high-confidence primitives. The next wave of `packages/ui` candidates needs a second consumer app to materialize before promotion can satisfy §15.1.

> **Implementation status (2026-05-26).** All 6 actionable "now" items below have landed. `packages/ui` was not touched. Deferred items (`drawer-primitives`, `leave-workspace-dialog`, auth bundle, `SectionPill` → MetaPill, `RunsheetMark`, future admin/external candidates) remain deferred as documented. See [§13 Implementation status](#13-implementation-status-post-audit) at the end of this doc for what landed and what is still on hold.

## 2. Top recommendations

Each item gives a one-line reason + suggested next step. Bucket + timing in `[brackets]`.

### Top 5 extraction / split candidates (ready now)

There are **0** direct `move-existing-to-ui` / `create-new-ui-primitive` / `split-ui-primitive-plus-dashboard-wrapper` candidates that pass the evidence thresholds with `now` timing. The next-best PRs adopt **existing** primitives rather than create new ones:

1. ✓ **Adopt `ConfirmDialog` in `remove-avatar-confirm-dialog.tsx`** [merge-in-dashboard / now] — **Done.** Inline Dialog composition replaced with `ConfirmDialog`; props and copy preserved.
2. ✓ **Adopt `ConfirmDialog` in `sign-out-others-confirm-dialog.tsx`** [merge-in-dashboard / now] — **Done.** Same migration as (1).
3. ✓ **Extract `UrlSlugPreview` to a dashboard helper** [merge-in-dashboard / now] — **Done.** New helper at [`apps/dashboard/src/components/data-display/url-slug-preview.tsx`](../../apps/dashboard/src/components/data-display/url-slug-preview.tsx); both slug-change dialogs consume it.
4. ✓ **Adopt `ConfirmDialog` inside `event-danger-zone-section`** [standardize-dashboard-pattern / now] — **Done.** Nested `EventLifecycleConfirmDialog` now wraps `ConfirmDialog`; error message slot passed as children; tone derived from action.
5. *(no fifth direct candidate at this time — explicitly noted as a finding)*

### Top 5 dashboard-only standardization candidates (ready now)

1. ✓ **`dangerActionButtonClassName` duplication** [standardize-dashboard-pattern / now] — **Done.** Extracted to [`apps/dashboard/src/components/form/danger-action-button.tsx`](../../apps/dashboard/src/components/form/danger-action-button.tsx); both danger-zone sections consume the wrapper component (`<DangerActionButton icon label disabled describedBy onClick>`).
2. ✓ **`UrlSlugPreview` dashboard helper** [merge-in-dashboard / now] — see §2 top-extraction item #3 (**Done**).
3. ✓ **Neutral confirm-dialog migrations (2 files)** [merge-in-dashboard / now] — see §2 top-extraction items #1 and #2 (**Done**).
4. ✓ **`EventLifecycleConfirmDialog` inline → primitive** [standardize-dashboard-pattern / now] — see §2 top-extraction item #4 (**Done**).
5. *(no fifth standardization candidate found — cross-module duplication is sparse, see §6 Dashboard shared-layer decision)*

### Top 5 explicit non-candidates

These are NOT candidates and were dismissed for the noted anti-pattern / boundary reason:

1. **All `*-status-badge` files (3)** [stay] — Already wrap `StatusBadge` correctly. §15.3 says domain wrappers stay.
2. **All `*-empty-state` files (4)** [stay] — Three of four wrap `EmptyStateCard` correctly. The fourth (`events-empty-state.tsx`) is a content hook, not a component — different pattern. §15.3.
3. **All `*-banner` / `*-notice` files (8)** [stay] — All wrap `AlertMessage`. Post-migration success; correct domain wrappers.
4. **Skeletons (`event-sidebar-skeleton`, `billing-page-skeleton`)** [stay] — Page-specific. Generalizing into ui would require domain words (e.g., "n rows") and isn't worth a `<RowSkeleton n={5} />`-style primitive yet.
5. **`account-tab-panel.tsx` and the five tab-content files** [stay] — A pure dispatcher and account-specific content. Extracting would push domain semantics into ui.

### Top 5 deferred candidates (named future consumer)

For each, the future app that would justify promotion:

1. **`drawer-primitives.tsx`** [defer-until-drawer-stabilizes / after-drawer] — H/L/M (high impact, large effort, medium confidence). Promote member-free subsets when §15.10 churn settles. **No future-app gate; this is purely a workstream gate.**
2. **`leave-workspace-dialog.tsx`** [defer-until-drawer-stabilizes / after-drawer] — Migration-plan §11 carry-forward. Unblocked by (1).
3. **`SectionPill` → ui Meta-pill** [defer-until-admin-or-external / after-admin-ext] — Matches the [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md) "Patterns deferred to call sites — Meta pill" entry. **Future consumer: both admin and external.** Promote when a 2nd domain needs the outlined-pill shape.
4. **`RunsheetMark`** [defer-until-admin-or-external / after-admin-ext] — Brand mark, 28 LOC, pure. **Future consumer: both admin and external.** Obvious second-app value but §15.1 requires a 2nd consumer in view.
5. **`AuthCard` / `AuthLayout` / `AuthInputField` / `AuthFooter` / `FormDivider`** [defer-until-admin-or-external / after-admin-ext] — Auth surface bundle. **Future consumer: admin** (external/attendee-briefing may not require login). Defer as a bundle; do not split.

## 3. Boundary rules and evidence thresholds

(Mirrors the methodology plan; included here so the doc stands alone.)

### Buckets

1. **move-existing-to-ui** — a pure dashboard component is relocated to `packages/ui` with minimal change.
2. **create-new-ui-primitive** — a shared visual shell is lifted out of several wrappers as a new ui primitive.
3. **split-ui-primitive-plus-dashboard-wrapper** — visual shell is pure but the file is coupled to i18n/router; ui gets the shell, dashboard keeps the wrapper. Precedent: `ErrorState` + `RouteErrorState`.
4. **merge-in-dashboard** — duplicate dashboard code converges into a dashboard-internal helper (not ui-worthy).
5. **standardize-dashboard-pattern** — multiple dashboard implementations should converge on a single pattern (naming, ordering, conventions) without physical consolidation.
6. **stay** — fine as-is.
7. **defer-until-admin-or-external** — primitive value uncertain until a second consumer app exists.
8. **defer-until-drawer-stabilizes** — blocked by active drawer-primitives churn (§15.10).
9. **no-action** — explicitly out of scope, or extraction violates the anti-pattern checklist.

### Evidence thresholds

- `move-existing-to-ui` requires ≥2 real consumers OR clearly generic primitive value with a *named* second-app consumer.
- `create-new-ui-primitive` requires ≥3 wrapper examples OR a clearly missing standard shape.
- `split-ui-primitive-plus-dashboard-wrapper` requires ≥2 dashboard instances that would each become thin wrappers.
- `merge-in-dashboard` / `standardize-dashboard-pattern` require ≥2 examples with measurable structural duplication.
- "Admin/external might need it later" alone is not sufficient — `defer-until-admin-or-external` requires identifying the specific future app.

### Anti-pattern checklist (any one disqualifies)

- Primitive would need many boolean props after extraction.
- Primitive props would need domain words (`<EventBadge variant="canceled">`).
- Wrapper would be more complex than the original.
- Saves few lines but hides reading intent.
- Would move i18n / router behavior into ui (violates ui boundary).
- Dashboard call sites become harder to read.

## 4. Cluster scorecards and narratives

8-12 promoted clusters, ordered by Impact × Confidence (and lower Effort first when tied). Clusters that are entirely `stay` are included briefly when they confirm a post-migration success worth recording.

### 4.1 Confirm-dialog migration follow-up

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | high |
| Domain coupling | low (neutral confirmations) |
| UI-package suitability | n/a (primitive already exists) |
| Current story coverage | none (for the 2 unmigrated dialogs) |
| Recommended action | `merge-in-dashboard` (×2) + `defer-until-drawer-stabilizes` (×1) |
| Impact | M |
| Effort | S (×2), M (×1) |
| Confidence | H |
| Suggested timing | now |
| First PR | One PR per dialog: replace inline `Dialog/DialogHeader/DialogFooter` with `<ConfirmDialog title=… description=… cancelLabel=… confirmLabel=… confirming={…} onConfirm={…} />`. No children needed. |

**Pattern.** Both [`remove-avatar-confirm-dialog.tsx`](../../apps/dashboard/src/modules/account/components/remove-avatar-confirm-dialog.tsx) and [`sign-out-others-confirm-dialog.tsx`](../../apps/dashboard/src/modules/account/components/sign-out-others-confirm-dialog.tsx) inline 60-70 lines of `Dialog/DialogContent/DialogHeader/DialogTitle/DialogDescription/DialogFooter` plus two `<Button>` children — the exact shape `ConfirmDialog` already provides. They are structurally identical to each other and to `event-slug-change-confirm-dialog.tsx` (which already uses the primitive), differing only in copy.

**Instances.**

- [`apps/dashboard/src/modules/account/components/remove-avatar-confirm-dialog.tsx`](../../apps/dashboard/src/modules/account/components/remove-avatar-confirm-dialog.tsx) — `merge-in-dashboard`, story `none`. Story not required (account dialogs are out-of-scope per Storybook-hardening "Out of scope" section).
- [`apps/dashboard/src/modules/account/components/sign-out-others-confirm-dialog.tsx`](../../apps/dashboard/src/modules/account/components/sign-out-others-confirm-dialog.tsx) — `merge-in-dashboard`, story `none`.
- [`apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx) — `defer-until-drawer-stabilizes` (uses `DestructiveConfirmationDialogContent` from `drawer-primitives.tsx`).

**Variance.** None worth noting — the 2 unmigrated dialogs are textbook ConfirmDialog adopters. The leave-workspace one is structurally different because it bakes a member-domain entity card via `DestructiveConfirmationDialogContent`.

**Risks / dependencies.** None for the 2 fresh migrations. The leave-workspace one is blocked by §15.10 (drawer-primitives.tsx churn).

**Anti-pattern check.** Considered: domain words in props (no — confirm-dialog is already neutral); wrapper complexity (no — wrapper would be ~10 lines).

**Surprising finding.** Migration plan §11 records "3 of 4 dialogs migrated", but the "4" in scope at that time was the slug-change + deactivate workspace set. **The audit surfaces 2 ADDITIONAL ConfirmDialog migration candidates** (`remove-avatar`, `sign-out-others`) that weren't on the original radar.

### 4.2 UrlSlugPreview helper

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | high |
| Domain coupling | medium (label copy is domain, structure is not) |
| UI-package suitability | low (only 2 consumers; cap at dashboard until 3rd) |
| Current story coverage | partial (only the workspaces variant has a story) |
| Recommended action | `merge-in-dashboard` |
| Impact | M |
| Effort | S |
| Confidence | H |
| Suggested timing | now |
| First PR | Extract `<UrlSlugPreview oldSlug newSlug prefix labelKey>` to `apps/dashboard/src/components/data-display/url-slug-preview.tsx`; replace both inlined `UrlPreviewRow` helpers with it. |

**Pattern.** Both slug-change dialogs render a 2-column grid (label + slug fragment) with a top "current URL" row and a bottom "new URL" row, separated by a 1px border. The events version uses prefix `/events/`; the workspaces version uses `app.runsheet.events/`. Identical structure.

**Instances.**

- [`apps/dashboard/src/modules/events/components/event-slug-change-confirm-dialog.tsx`](../../apps/dashboard/src/modules/events/components/event-slug-change-confirm-dialog.tsx:64-86) — local `UrlPreviewRow`.
- [`apps/dashboard/src/modules/workspaces/settings/components/slug-change-confirm-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/slug-change-confirm-dialog.tsx:60-83) — local `UrlPreviewRow`.

**Variance.** Prefix string (`/events/` vs `app.runsheet.events/`) and the workspaces version adds a `title` attribute for hover-preview of the full URL.

**Risks / dependencies.** None. Trivial extraction.

**Anti-pattern check.** Considered domain words in props (no — `prefix` is generic; `labelKey` is passed by the caller).

### 4.3 Danger-zone section pattern

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | medium-high |
| Domain coupling | high (workspace vs event lifecycle actions are different) |
| UI-package suitability | low (already uses `SettingsPanel` from ui; sections compose this) |
| Current story coverage | partial (workspaces version has a story; events version does not) |
| Recommended action | `standardize-dashboard-pattern` |
| Impact | M |
| Effort | S |
| Confidence | H |
| Suggested timing | now |
| First PR | Extract `dangerActionButtonClassName` and/or a `<DangerActionButton icon label onClick disabled describedBy>` wrapper to `apps/dashboard/src/components/form/danger-action-button.tsx`; update both consumers. |

**Pattern.** Both [`workspaces/settings/danger-zone-section.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx) and [`events/event-danger-zone-section.tsx`](../../apps/dashboard/src/modules/events/components/event-danger-zone-section.tsx) compose `SettingsPanel + SettingsPanelHeader + SettingsPanelTitle (text-status-red-fg) + SettingsPanelGroup variant="danger"` and contain N `SettingsPanelRow` rows with the same label/description/destructive-button structure. The destructive button has an identical, verbatim 11-class `className` string inlined in both files.

**Instances.**

- [`apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx:133) — inlined `className`, 3 row instances (transfer, leave, deactivate).
- [`apps/dashboard/src/modules/events/components/event-danger-zone-section.tsx`](../../apps/dashboard/src/modules/events/components/event-danger-zone-section.tsx:88-89) — extracted to a module-local constant `dangerActionButtonClassName` but the string itself is identical, and the constant is not shared.

**Variance.** Each consumer has its own row-render loop (3 fixed rows in workspaces; data-driven 1-3 rows in events). The button shape is identical.

**Risks / dependencies.** Low. If a third consumer materializes (event-level role deletion, item lifecycle), the helper is ready.

**Anti-pattern check.** Considered: many boolean props (no — `icon label onClick disabled describedBy` is enough); wrapper more complex (no — exactly mirrors the current inline shape).

**Side-finding.** The `EventLifecycleConfirmDialog` nested inside [`event-danger-zone-section.tsx`](../../apps/dashboard/src/modules/events/components/event-danger-zone-section.tsx:205-267) reimplements `ConfirmDialog`. A second small PR could replace it with the primitive.

### 4.4 Banner / notice cluster (post-migration success)

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | low (across consumers) |
| Domain coupling | medium (copy is domain) |
| UI-package suitability | n/a (`AlertMessage` already in ui) |
| Current story coverage | good (all 8 have stories) |
| Recommended action | `stay` |
| Impact | — |
| Effort | — |
| Confidence | H |
| Suggested timing | no-action |
| First PR | none |

**Pattern.** 8 dashboard banners (1 events, 7 billing) all wrap `AlertMessage` with tone-specific icon + body + optional action. Sample inspections confirmed `EventArchivedBanner`, `CancelingNotice`, `OverLimitBanner`, `FreeLimitsReachingBanner` all use the primitive correctly.

**Instances.** 8 files in `banner` cluster — all `stay`. See matrix.

**Why this is recorded.** Confirms that the `AlertMessage` primitive landed in Phase 2 and is doing its job. Future banners should continue to wrap it; no new ui primitive is needed for the banner pattern.

### 4.5 Empty-state cluster (correct domain wrappers + 1 hook)

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | low |
| Domain coupling | high |
| UI-package suitability | n/a (`EmptyStateCard` already in ui) |
| Current story coverage | partial (3 of 4 have stories) |
| Recommended action | `stay` (all instances) |
| Impact | — |
| Effort | — |
| Confidence | H |
| Suggested timing | no-action |
| First PR | none |

**Pattern.** Three of four `*-empty-state` files are components that wrap `EmptyStateCard` with domain-specific icon + copy + actions. The fourth ([`events-empty-state.tsx`](../../apps/dashboard/src/modules/events/components/events-empty-state.tsx)) is a *hook* (`useEventsEmptyState`) that returns `{ empty, filtered }` content blobs — a different shape from the others. Likely consumed elsewhere (a generic empty-state render site reading from this hook). Not a duplicate, not a candidate.

**Instances.** 4 files in `empty-state-wrapper` cluster — all `stay`. See matrix.

**Anti-pattern check.** Considered consolidating with a `useDomainEmptyState` hook pattern — but only 1 file uses the hook shape; no duplication.

### 4.6 Status-badge wrappers (correct per §15.3)

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | medium (structure repeats) |
| Domain coupling | high (status keys are domain) |
| UI-package suitability | n/a (`StatusBadge` already in ui) |
| Current story coverage | good (2 of 3 have stories) |
| Recommended action | `stay` |
| Impact | — |
| Effort | — |
| Confidence | H |
| Suggested timing | no-action |
| First PR | none |

**Pattern.** `ItemStatusBadge`, `GuestlistStatusBadge`, `BillingStatusBadge` all wrap `StatusBadge` with a domain-`status` → tone mapping + i18n label. Pattern is exactly the §16.1 example in the migration plan. §15.3 explicitly lists these as wrappers that **will not move**.

**Instances.** 3 files in `status-badge-wrapper` cluster — all `stay`. See matrix.

### 4.7 Drawer primitives (deferred)

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | medium (concentrated in one file) |
| Domain coupling | high (member-specific avatar/email card baked in) |
| UI-package suitability | mixed — some subsets are pure, most are member-domain |
| Current story coverage | none (drawer-primitives), partial (consumers) |
| Recommended action | `defer-until-drawer-stabilizes` |
| Impact | H (unlocks `leave-workspace-dialog` migration and possibly cleaner domain drawers) |
| Effort | L |
| Confidence | M |
| Suggested timing | after-drawer |
| First PR | (deferred — no PR until §15.10 churn settles) |

**Pattern.** [`drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) (475 LOC, latest commit `02bed44e Update drawer-primitives.tsx`) re-exports sheet primitives and adds `MemberDrawerHeader`, `DestructiveConfirmationDialogContent`, and other compositions that mix sheet structure with member-domain UI (avatar, email, status). Per §15.10, active edits make any extraction now likely to cause merge churn.

**Instances.**

- [`apps/dashboard/src/components/drawer/drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) — the file itself.
- [`apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx) — primary blocked consumer.
- 5 `domain-drawer` files (member, invitation, role create/detail, custom-field) — all `stay`. They use sheet primitives directly and would benefit from a cleaner shared shell *if* one emerges from this file.

**Risks / dependencies.** Self-imposed. Re-evaluate after the file stops receiving frequent edits.

### 4.8 Auth surface (defer-until-admin-or-external)

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | low (each file plays a distinct role) |
| Domain coupling | low for shell pieces, high for forms |
| UI-package suitability | medium (shell pieces could ui; forms must not) |
| Current story coverage | partial (8 of 13 have stories) |
| Recommended action | `defer-until-admin-or-external` (×6 shell pieces); `stay` (×7 forms / legal links / oauth button) |
| Impact | M |
| Effort | S each (shell pieces are small) |
| Confidence | M-H |
| Suggested timing | after-admin-ext |
| First PR | (deferred — bundle these when admin app lands) |

**Pattern.** Auth components split into two groups: visual shell pieces (`RunsheetMark`, `AuthCard`, `AuthLayout`, `AuthFooter`, `AuthInputField`, `FormDivider`) that are pure or near-pure, and full forms (`LoginForm`, `RegisterForm`, `ForgotPasswordForm`, `ResetPasswordForm`) that contain router/i18n/local logic and stay in dashboard.

**Future consumer.** Admin app will need auth (login/refresh). External (attendee briefing) may use a different auth surface (token from URL) and not benefit. Conservative reading: **admin** is the named consumer; **external** is unclear.

**Anti-pattern check for forms.** Forms include router (post-submit navigate) and i18n. Cannot move to ui.

### 4.9 Meta-pill cluster (deferred + one no-action)

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | low (only 2 instances, different shapes) |
| Domain coupling | low (SectionPill) / medium (CreateEventStatusPill) |
| UI-package suitability | medium — matches existing ui/CLAUDE.md deferred pattern |
| Current story coverage | partial (SectionPill has story; CreateEventStatusPill doesn't due to shell decorator) |
| Recommended action | `defer-until-admin-or-external` (SectionPill); `no-action` (CreateEventStatusPill) |
| Impact | L |
| Effort | S |
| Confidence | M |
| Suggested timing | after-admin-ext / no-action |
| First PR | (deferred) |

**Pattern.** [`SectionPill`](../../apps/dashboard/src/modules/events/create-event/components/section-pill.tsx) is a 20-LOC outlined pill (required = soft red fill, optional = dashed border). It matches the "Meta pill" entry in the [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md) "Patterns deferred to call sites" list — promote when a 2nd domain needs the same shape. [`CreateEventStatusPill`](../../apps/dashboard/src/modules/events/create-event/components/create-event-status-pill.tsx) uses `useRouteShell` to inject itself into the topbar slot, which makes it a poor primitive candidate (the shell-decorator dependency would have to move into ui).

### 4.10 Domain drawers (stay; partly gated on §15.10)

**Scorecard.**

| Field | Value |
|-------|-------|
| Duplication level | medium (sheet shell structure) |
| Domain coupling | high (each drawer is feature-specific) |
| UI-package suitability | low (most logic is domain) |
| Current story coverage | good (4 of 5 have stories) |
| Recommended action | `stay` |
| Impact | L |
| Effort | M |
| Confidence | M |
| Suggested timing | no-action (re-evaluate after drawer-primitives stabilizes) |
| First PR | none |

**Pattern.** Five domain drawers (`custom-field-drawer`, `invitation-detail-drawer`, `member-detail-drawer`, `role-create-drawer`, `role-detail-drawer`) compose sheet primitives directly. Each is large (165-779 LOC) and tightly coupled to its module's API and forms. They do NOT show the same kind of duplication as the danger-zone sections; the shared shell is `Sheet` from ui itself.

## 5. Proposed roadmap

A suggested PR order for the "now" timing (all complete as of 2026-05-26 — see [§13](#13-implementation-status-post-audit)):

1. ✓ **PR-A (S):** Migrate `remove-avatar-confirm-dialog` to `ConfirmDialog`. **Done.**
2. ✓ **PR-B (S):** Migrate `sign-out-others-confirm-dialog` to `ConfirmDialog`. **Done.**
3. ✓ **PR-C (S):** Extract `UrlSlugPreview` to `apps/dashboard/src/components/data-display/url-slug-preview.tsx`; update both slug-change confirm dialogs to consume it. **Done.**
4. ✓ **PR-D (S):** Extract `DangerActionButton` to `apps/dashboard/src/components/form/danger-action-button.tsx`; update both danger-zone sections. **Done.**
5. ✓ **PR-E (S, optional):** Replace the nested `EventLifecycleConfirmDialog` in `event-danger-zone-section.tsx` with `ConfirmDialog`. **Done.**

After PR-E, the surface is at a sensible plateau. The remaining backlog is gated:

- After `drawer-primitives.tsx` churn settles (§15.10): PR for `leave-workspace-dialog` ConfirmDialog migration.
- After admin/external app lands: bundle auth-surface promotion to ui (PRs F-J), Meta-pill promotion (PR-K), RunsheetMark promotion (PR-L).

Total "now" effort: ~5 small PRs, mostly 1-3 files each. None touches `packages/ui`. Verification per PR: ensure existing stories still pass, no test changes required (dashboard tests are unit-only per dashboard CLAUDE.md).

## 6. Dashboard shared-layer decision

**Question:** Should the dashboard add a subdivided shared layer (e.g., `apps/dashboard/src/components/product/*`, `apps/dashboard/src/components/domain/*`) beyond the current flat `apps/dashboard/src/components/{data-display,drawer,form,layout,routing,shell}/`?

**Recommendation:** **Don't introduce a subdivided layer yet.** Defer until cross-module duplication exceeds ~5 distinct patterns.

**Analysis.** This audit surfaced exactly two cross-module duplication patterns:

- `UrlPreviewRow` (events + workspaces/settings) → `UrlSlugPreview` helper.
- `dangerActionButtonClassName` (events + workspaces/settings) → `DangerActionButton` helper.

Both fit cleanly under the existing flat layout:

- `apps/dashboard/src/components/data-display/url-slug-preview.tsx`
- `apps/dashboard/src/components/form/danger-action-button.tsx`

The existing flat layer is doing the job it was designed for. A new `product/` or `domain/` subfolder would create taxonomy-decision overhead for what is currently a 2-component need. Reassess when the dashboard accumulates ~5+ shared helpers that don't fit `data-display` / `drawer` / `form` / `layout` / `routing` / `shell`.

## 7. Future-app considerations

Deferred candidates mapped to the likely future consumer:

| Item | admin | external | both | unclear |
|------|-------|----------|------|---------|
| `RunsheetMark` | | | ✓ | |
| `AuthCard`, `AuthLayout`, `AuthInputField`, `AuthFooter`, `FormDivider` | ✓ | | | |
| `SectionPill` → Meta pill | | | ✓ | |
| `leave-workspace-dialog` (after drawer settles) | n/a | n/a | dashboard-only | |
| `drawer-primitives` subsets (after drawer settles) | possibly | possibly | speculative until 2nd consumer | ✓ |

External (attendee briefing) is the more speculative app — it may have a token-based auth flow that doesn't share the dashboard's auth surface. If that flow is small (a single tokenized landing route), the auth bundle promotion lands when admin arrives, not external.

Items marked "unclear" in the table do not drive extraction — they would only be revisited if the 2nd consumer materializes.

## 8. Carry-forward reconciliation

Reconciliation with the six deferred items in [`docs/dev/frontend-ui-migration-plan.md:703-710`](frontend-ui-migration-plan.md:703):

| §11 deferred item | This audit's bucket | This audit's cluster | Notes |
|-------------------|---------------------|----------------------|-------|
| `leave-workspace-dialog` migration to `ConfirmDialog` | `defer-until-drawer-stabilizes` | confirm-dialog-migration | Matches §11. Carries forward. |
| `DraggableListRow` primitive (needs 3rd consumer) | n/a (no instances in current matrix) | — | The 13 row files in the matrix include `event-create-date-row`, `event-membership-row`, `events-mobile-row`, etc. None are explicitly drag-and-drop today. **Carry forward unchanged**: still waiting for a real 3rd drag-row consumer. |
| `create-event-status-pill` story | `no-action` | meta-pill | Matches storybook-hardening §6.2. Shell decorator blocker is real; not a candidate for this audit. |
| Three billing page→view splits (`billing-settings-page`, `plans-pricing-page`, `billing-success-page`) | out of scope (pages excluded) | — | Carry forward to storybook-hardening §6.5 unchanged. This audit excludes `*-page.tsx`. |
| Account / auth form stories | out of scope (per Storybook-hardening "Out of scope" section) | auth-surface | Carry forward unchanged. |
| Boundary-script extension (forbid i18n / router / urql / gql.tada / @/ imports from packages/ui/src/**) | orthogonal (lint config, not a component classification) | — | Carry forward unchanged. Would automate enforcement of §15.6/15.7. |

No double-counting: each deferred item is acknowledged here exactly once. No contradiction: the audit's `defer-until-drawer-stabilizes` and `no-action` buckets align with the migration plan's stated rationale.

## 9. Open questions

1. **Auth bundle scope** — when admin app lands, should auth promotion be a bundle (5+ files in one PR) or one file per PR? Bundle is simpler given the files share styles; per-file may be easier to review.
2. **`DangerActionButton` shape** — extract as a CSS constant (`export const dangerActionButtonClassName = "…"`) or as a wrapper component? Constant is smaller; wrapper enforces icon + label + describedBy props. Recommend wrapper.
3. **`UrlSlugPreview` ui promotion** — once a 3rd dashboard consumer of `UrlSlugPreview` appears (or admin needs a slug preview), promote to `packages/ui/src/components/data-display/url-slug-preview.tsx`. Until then, the dashboard helper is enough.
4. **Story baselines for migrated dialogs** — should new stories be added when migrating `remove-avatar-confirm-dialog` and `sign-out-others-confirm-dialog`? Account dialogs are out-of-scope per Storybook-hardening, so no — but if the policy changes, these become easy additions.
5. **`EventLifecycleConfirmDialog` extraction** — keep nested inside `event-danger-zone-section.tsx`, or promote to a sibling file before migrating to `ConfirmDialog`? The latter is cleaner for diff review; the former is more local.

## 10. Methodology note

This audit was produced via the five-pass workflow in [`/Users/gijs/.claude/plans/starting-phase-7-cleanup-sorted-simon.md`](/Users/gijs/.claude/plans/starting-phase-7-cleanup-sorted-simon.md):

- **Pass 1** enumerated 181 in-scope `.tsx` files (excluding `*-page.tsx`, `*-page.lazy.tsx`, `*.stories.tsx`, `*.test.tsx`, and shadcn vendor primitives in `packages/ui/src/components/ui/`).
- **Pass 2** probed LOC, dep flags (i18n / gql / router / local / pure), and story coverage (`<base>.stories.tsx` and PascalCase variants) via a Python script. Output saved as TSV.
- **Pass 3** assigned tags from a controlled vocabulary using filename suffix as a seed plus targeted file reads to disambiguate.
- **Pass 4** grouped matrix rows by tag and structural similarity. Clusters promoted only if they passed the evidence thresholds in §3.
- **Pass 5** assigned one of the 9 buckets to every row plus impact/effort/confidence/timing. 17 explicit overrides were applied to rows where direct file reading proved a non-default bucket. The remaining 164 rows took the default mapping from their tag.

Targeted file reads during execution: ~12 files (one representative per candidate cluster). Reads informed the override list; no other files were modified.

## 11. Verification

Counts:

- **Enumerated file count:** 181.
- **Matrix row count (Appendix A):** 181.
- **Per-bucket counts:** `stay` 165 · `defer-until-admin-or-external` 7 · `merge-in-dashboard` 4 · `defer-until-drawer-stabilizes` 2 · `standardize-dashboard-pattern` 2 · `no-action` 1.
- **Promoted cluster count (§4):** 10 clusters with scorecards (4.1–4.10).

Reconcile:

- Enumerated count = matrix count: **yes** (181 = 181).
- Every matrix row has a non-empty Bucket cell: **yes** (script enforces a default if no override).
- Every recommendation with bucket `move-existing-to-ui` / `create-new-ui-primitive` / `split-ui-primitive-plus-dashboard-wrapper` has import/dependency proof: **vacuously yes** — those bucket counts are 0. The audit explicitly records "no direct ui-bound candidates ready now" as a finding.
- Top 3 ui candidates have target API sketches: **vacuously yes** — see "Target API sketches" below for the future-promotion candidates instead.
- Dashboard shared-layer decision present (§6): **yes**.
- Future-apps lens applied to every `defer-until-admin-or-external` item (§7): **yes**.
- Six §11 deferred items reconciled (§8): **yes**.

Git status check (run after writing this doc): should show only `docs/dev/ui-extraction-opportunities.md` as new.

## 12. Target API sketches (deferred candidates)

Since no ui-bound candidate is ready *now*, the sketches below are for the deferred candidates that will become ui primitives once a second consumer materializes. Each is intended to demonstrate that the abstraction looks healthy (small surface, no domain words).

### `MetaPill` (deferred — section-pill graduation)

```ts
// packages/ui/src/components/data-display/meta-pill.tsx (future)
type MetaPillProps = {
  children: ReactNode;
  tone?: "neutral" | "info" | "warning" | "danger";
  variant?: "solid" | "outline" | "dashed";
  icon?: ReactNode;
};
```

Maps `required` → `tone="danger" variant="solid"`, `optional` → `variant="dashed"`. Stays neutral; the call site picks tone.

### `RunsheetMark` (deferred — brand mark)

```ts
// packages/ui/src/components/data-display/runsheet-mark.tsx (future)
type RunsheetMarkProps = {
  size?: number | "sm" | "md" | "lg";
  variant?: "wordmark" | "mark";
  className?: string;
};
```

Pure SVG composition; no domain words; size variant matches the existing dashboard call shape.

### `UrlSlugPreview` (deferred — dashboard helper first)

```ts
// apps/dashboard/src/components/data-display/url-slug-preview.tsx (now)
// → packages/ui/src/components/data-display/url-slug-preview.tsx (future, when 3rd consumer exists)
type UrlSlugPreviewProps = {
  rows: Array<{
    label: ReactNode;
    slug: string;
    emphasized?: boolean;
  }>;
  prefix: ReactNode;
  className?: string;
};
```

Generic enough for events `/events/`, workspaces `app.runsheet.events/`, and any future short-slug surface (e.g., admin tenant slug). No domain words.

## 13. Implementation status (post-audit)

Status pass landed on **2026-05-26**. `packages/ui` was not touched. No new primitives created. No barrel files introduced. No drawer / admin / external work started. Translated copy stays in the dashboard call sites.

### Landed

- **Account confirm dialogs** — both [`remove-avatar-confirm-dialog.tsx`](../../apps/dashboard/src/modules/account/components/remove-avatar-confirm-dialog.tsx) and [`sign-out-others-confirm-dialog.tsx`](../../apps/dashboard/src/modules/account/components/sign-out-others-confirm-dialog.tsx) now consume `ConfirmDialog` directly. Inline `Dialog/DialogContent/DialogHeader/DialogFooter/Button/Spinner` removed. Props, callers, and i18n keys unchanged.
- **`UrlSlugPreview` dashboard helper** — new at [`apps/dashboard/src/components/data-display/url-slug-preview.tsx`](../../apps/dashboard/src/components/data-display/url-slug-preview.tsx). Adopted by [`event-slug-change-confirm-dialog.tsx`](../../apps/dashboard/src/modules/events/components/event-slug-change-confirm-dialog.tsx) and [`workspaces/settings/slug-change-confirm-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/slug-change-confirm-dialog.tsx). Optional `showFullUrlTitle` flag preserves the workspaces variant's hover tooltip behavior. Colocated story added at `UrlSlugPreview.stories.tsx`.
- **`DangerActionButton` dashboard helper** — new at [`apps/dashboard/src/components/form/danger-action-button.tsx`](../../apps/dashboard/src/components/form/danger-action-button.tsx). Adopted by [`event-danger-zone-section.tsx`](../../apps/dashboard/src/modules/events/components/event-danger-zone-section.tsx) (one row, data-driven) and [`workspaces/settings/danger-zone-section.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx) (three rows: transfer, leave, deactivate). Verbatim 11-class destructive-button string deleted from both call sites. `aria-describedby` semantics preserved per call site (always-on for deactivate; disabled-only for transfer/leave). Colocated story added at `DangerActionButton.stories.tsx`.
- **`EventLifecycleConfirmDialog` migration** — the nested component inside [`event-danger-zone-section.tsx`](../../apps/dashboard/src/modules/events/components/event-danger-zone-section.tsx) now wraps `ConfirmDialog`. Tone is derived per action (`restore` → `default`, `archive`/`delete` → `destructive`). The submitting-state copy is preserved via `confirmingLabel` and `confirming`; the inline error message (`errorKey`) is rendered as `ConfirmDialog` children. Open/close, disabled, and confirm semantics unchanged. Padding (`p-6` → `p-5`) and button size (default → `sm`) shift to align with the other migrated dialogs; this matches the post-Phase-3 convention.

### Deferred (unchanged)

- [`leave-workspace-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx) — still blocked by `drawer-primitives.tsx` (§4.1, §4.7, §15.10).
- [`drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) — defer-until-drawer-stabilizes (§4.7).
- Auth bundle (`AuthCard`, `AuthLayout`, `AuthInputField`, `AuthFooter`, `FormDivider`, `RunsheetMark`) — defer-until-admin-or-external (§4.8, §7).
- `SectionPill` → MetaPill — defer-until-admin-or-external (§4.9).
- `create-event-status-pill` — no-action (shell-decorator blocker, §4.9, storybook-hardening §6.2).
- `DraggableListRow` ui promotion — waiting for a 3rd consumer (§8 carry-forward).
- Three billing page→view splits — out of audit scope (carry-forward to storybook-hardening §6.5).

### `packages/ui` impact

None. The audit's promise was that no `packages/ui` candidate was ready *now*, and this implementation pass kept that boundary. Future promotion of `UrlSlugPreview` and `DangerActionButton` is gated on a 3rd dashboard consumer or a second app appearing (§8.4 of the migration plan).

## Appendix A — Full inventory matrix

Sort order: actionable buckets first (by Impact then Module), then `stay`, then `no-action`. Path shown relative to `apps/dashboard/src/` or `packages/ui/src/`.

| Path | Module | Tag | LOC | Deps | Story | Cluster | Bucket | Impact | Effort | Conf | Timing | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| modules/account/components/remove-avatar-confirm-dialog.tsx | account | dialog | 70 | i18n | — | confirm-dialog-migration | merge-in-dashboard | M | S | H | now | Inlines raw Dialog/DialogHeader/DialogFooter; migrate to ConfirmDialog primitive (neutral, no children). |
| modules/account/components/sign-out-others-confirm-dialog.tsx | account | dialog | 67 | i18n | — | confirm-dialog-migration | merge-in-dashboard | M | S | H | now | Inlines raw Dialog/DialogHeader/DialogFooter; migrate to ConfirmDialog primitive (neutral, no children). |
| modules/events/components/event-slug-change-confirm-dialog.tsx | events | dialog | 85 | i18n | — | url-slug-preview | merge-in-dashboard | M | S | H | now | Local UrlPreviewRow duplicated with workspaces slug-change dialog; share a dashboard helper. |
| modules/workspaces/settings/components/slug-change-confirm-dialog.tsx | workspaces/settings | dialog | 82 | i18n | ✓ | url-slug-preview | merge-in-dashboard | M | S | H | now | Local UrlPreviewRow duplicated with events slug-change dialog; share a dashboard helper. |
| modules/events/components/event-danger-zone-section.tsx | events | section | 267 | i18n,router,local | — | danger-zone-section | standardize-dashboard-pattern | M | S | H | now | Duplicates dangerActionButtonClassName with workspaces/settings/danger-zone-section.tsx; also inlines an EventLifecycleConfirmDialog that could use ConfirmDialog primitive. |
| modules/workspaces/settings/components/danger-zone-section.tsx | workspaces/settings | section | 227 | i18n,router,local | ✓ | danger-zone-section | standardize-dashboard-pattern | M | S | H | now | Duplicates dangerActionButtonClassName (verbatim) with event-danger-zone-section.tsx; extract to shared dashboard helper or wrapper button. |
| components/drawer/drawer-primitives.tsx | _shared | drawer | 475 | i18n | — | drawer-primitives | defer-until-drawer-stabilizes | H | L | M | after-drawer | 475 LOC mixed-domain file; recent active edits (§15.10). Extract clean member-free subsets only when churn settles. |
| modules/workspaces/members/components/leave-workspace-dialog.tsx | workspaces/members | dialog | 71 | i18n,router,local | — | confirm-dialog-migration | defer-until-drawer-stabilizes | M | M | H | after-drawer | Uses DestructiveConfirmationDialogContent from drawer-primitives.tsx; migration-plan §11 carry-forward; §15.10 defer. |
| modules/auth/components/runsheet-mark.tsx | auth | mark | 28 | pure | — | auth-surface | defer-until-admin-or-external | M | S | H | after-admin-ext | Brand mark; obvious second-app value (admin, external). Defer until 2nd consumer is in view per §15.1. |
| modules/auth/components/auth-card.tsx | auth | card | 36 | pure | ✓ | auth-surface | defer-until-admin-or-external | M | S | M | after-admin-ext | Auth shell card; reusable shape, defer until admin app needs the same surface. |
| modules/auth/components/auth-layout.tsx | auth | layout | 25 | i18n,local | ✓ | auth-surface | defer-until-admin-or-external | M | S | M | after-admin-ext | Auth layout shell. |
| modules/auth/components/auth-footer.tsx | auth | footer | 20 | pure | — | auth-surface | defer-until-admin-or-external | L | S | M | after-admin-ext | Pure auth footer. |
| modules/auth/components/auth-input-field.tsx | auth | field | 99 | pure | ✓ | auth-surface | defer-until-admin-or-external | L | S | M | after-admin-ext | Pure 99-LOC auth-tuned input; defer. |
| modules/auth/components/form-divider.tsx | auth | divider | 22 | pure | — | auth-surface | defer-until-admin-or-external | L | S | M | after-admin-ext | Or-divider line; trivial, defer. |
| modules/events/create-event/components/section-pill.tsx | events/create-event | pill | 20 | pure | ✓ | meta-pill | defer-until-admin-or-external | L | S | M | after-admin-ext | Pure 20-LOC outlined-pill component. Matches ui/CLAUDE.md 'Meta pill' deferred-to-call-sites pattern. Promote when a 2nd domain needs the same shape (likely admin/external). |
| components/data-display/workspace-avatar.tsx | _shared | other | 47 | pure | — | — | stay | L | S | L | no-action |  |
| components/form/form.tsx | _shared | form | 67 | local | — | form | stay | L | S | M | no-action | Domain form. |
| components/layout/dashboard-layout.tsx | _shared | layout | 77 | local | — | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/routing/button-link.tsx | _shared | other | 22 | router | ✓ | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/routing/route-error-state.tsx | _shared | other | 37 | i18n | ✓ | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/routing/route-not-found-state.tsx | _shared | other | 27 | i18n,local | ✓ | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/routing/unfinished-route-state.tsx | _shared | other | 63 | local | ✓ | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/shell/breadcrumbs.tsx | _shared | other | 76 | i18n,router,local | — | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/shell/dashboard-sidebar.tsx | _shared | sidebar | 42 | local | — | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/shell/dashboard-topbar.tsx | _shared | other | 68 | i18n,router,local | — | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/shell/route-shell/provider.tsx | _shared | other | 97 | router,local | — | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/shell/sidebar-nav.tsx | _shared | nav | 313 | i18n,router,local | ✓ | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/shell/user-menu.tsx | _shared | other | 138 | i18n,router,local | — | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/shell/workspace-switcher.tsx | _shared | switcher | 152 | i18n,router,local | ✓ | app-shell | stay | L | S | H | no-action | App shell / routing infrastructure; stays in dashboard /components/. |
| components/data-display/image-placeholder.tsx | _ui | other | 48 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/data-display/payment-card-brand-icon.tsx | _ui | other | 80 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/data-display/status-badge.tsx | _ui | badge | 77 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/data-display/status-circle.tsx | _ui | other | 174 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/feedback/alert-message.tsx | _ui | other | 142 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/feedback/confirm-dialog.tsx | _ui | dialog | 91 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/feedback/empty-state-card.tsx | _ui | card | 69 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/feedback/error-state.tsx | _ui | other | 72 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/feedback/pending-state.tsx | _ui | other | 25 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/forms/colorpicker.tsx | _ui | other | 101 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/forms/datepicker.tsx | _ui | other | 509 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| components/layout/settings-panel.tsx | _ui | panel | 309 | pure | ✓ | _ui-primitive | stay | L | S | H | no-action | Already in ui. |
| modules/account/components/account-dialog-identity.tsx | account | other | 50 | local | — | — | stay | L | S | L | no-action |  |
| modules/account/components/account-dialog.tsx | account | dialog | 101 | i18n,router,local | — | — | stay | L | M | M | no-action | Form/membership dialog with domain content; not a ConfirmDialog candidate. |
| modules/account/components/account-tab-nav.tsx | account | nav | 112 | i18n,local | — | — | stay | L | S | M | no-action | Domain navigation. |
| modules/account/components/account-tab-panel.tsx | account | panel | 24 | local | — | panel | stay | L | M | M | no-action | Domain detail panel. |
| modules/account/components/avatar-control.tsx | account | control | 156 | i18n,local | — | — | stay | L | S | M | no-action | Domain form field. |
| modules/account/components/email-field.tsx | account | field | 192 | i18n,local | — | — | stay | L | S | M | no-action | Domain form field. |
| modules/account/components/google-tab.tsx | account | tab | 164 | i18n,router,local | — | account-tab-panel | stay | L | S | H | no-action | Account dialog tab content; account-specific. |
| modules/account/components/language-field.tsx | account | field | 56 | i18n,local | — | — | stay | L | S | M | no-action | Domain form field. |
| modules/account/components/name-fields.tsx | account | other | 82 | i18n,local | — | — | stay | L | S | L | no-action |  |
| modules/account/components/notifications-tab.tsx | account | tab | 249 | i18n,local | — | account-tab-panel | stay | L | S | H | no-action | Account dialog tab content; account-specific. |
| modules/account/components/password-tab.tsx | account | tab | 189 | i18n,local | — | account-tab-panel | stay | L | S | H | no-action | Account dialog tab content; account-specific. |
| modules/account/components/profile-tab.tsx | account | tab | 120 | i18n,local | — | account-tab-panel | stay | L | S | H | no-action | Account dialog tab content; account-specific. |
| modules/account/components/session-row.tsx | account | row | 95 | i18n,local | — | row | stay | L | S | M | no-action | Domain list row. |
| modules/account/components/sessions-tab.tsx | account | tab | 213 | i18n,local | — | account-tab-panel | stay | L | S | H | no-action | Account dialog tab content; account-specific. |
| modules/account/components/tab-coming-soon.tsx | account | other | 45 | i18n,local | — | — | stay | L | S | L | no-action |  |
| modules/account/components/timezone-field.tsx | account | field | 86 | i18n,local | — | — | stay | L | S | M | no-action | Domain form field. |
| modules/auth/components/auth-legal-links.tsx | auth | other | 25 | i18n | ✓ | auth-surface | stay | L | S | M | no-action | Legal copy = i18n; keep wrapper in dashboard. |
| modules/auth/components/forgot-password-form.tsx | auth | form | 169 | i18n,router,local | — | auth-surface | stay | L | S | M | no-action | Domain form. |
| modules/auth/components/google-oauth-button.tsx | auth | button | 36 | i18n,local | ✓ | auth-surface | stay | L | S | L | no-action |  |
| modules/auth/components/login-form.tsx | auth | form | 156 | i18n,router,local | — | auth-surface | stay | L | S | M | no-action | Domain form. |
| modules/auth/components/register-form.tsx | auth | form | 207 | i18n,router,local | — | auth-surface | stay | L | S | M | no-action | Domain form. |
| modules/auth/components/reset-password-form.tsx | auth | form | 153 | i18n,router,local | — | auth-surface | stay | L | S | M | no-action | Domain form. |
| modules/auth/components/status-feedback-card.tsx | auth | card | 86 | router,local | ✓ | auth-surface | stay | L | S | M | no-action | Domain card. |
| modules/events/components/event-archived-banner.tsx | events | banner | 22 | i18n | ✓ | banner | stay | L | S | H | no-action | Uses AlertMessage primitive; correct domain wrapper per §15.3. |
| modules/events/components/event-date-form-dialog.tsx | events | dialog | 190 | i18n,local | — | — | stay | L | M | M | no-action | Form/membership dialog with domain content; not a ConfirmDialog candidate. |
| modules/events/components/event-dates-editor.tsx | events | other | 290 | i18n,local | — | — | stay | L | S | L | no-action |  |
| modules/events/components/event-image-control.tsx | events | control | 186 | i18n,router,local | — | — | stay | L | S | M | no-action | Domain form field. |
| modules/events/components/event-members-view.tsx | events | view | 379 | i18n,local | ✓ | — | stay | L | S | M | no-action | Module view shell. |
| modules/events/components/event-membership-dialogs.tsx | events | other | 586 | i18n,local | — | — | stay | L | S | L | no-action |  |
| modules/events/components/event-membership-row.tsx | events | row | 181 | i18n,local | ✓ | row | stay | L | S | M | no-action | Domain list row. |
| modules/events/components/event-nav-group.tsx | events | other | 26 | i18n | — | — | stay | L | S | L | no-action |  |
| modules/events/components/event-nav-item.tsx | events | other | 48 | i18n,router,local | — | — | stay | L | S | L | no-action |  |
| modules/events/components/event-nav-nested-item.tsx | events | other | 103 | i18n,router,local | — | — | stay | L | S | L | no-action |  |
| modules/events/components/event-nav.tsx | events | nav | 101 | i18n,router,local | — | — | stay | L | S | M | no-action | Domain navigation. |
| modules/events/components/event-section-placeholder.tsx | events | other | 31 | i18n,local | — | — | stay | L | S | L | no-action |  |
| modules/events/components/event-sidebar-skeleton.tsx | events | skeleton | 87 | i18n | ✓ | skeleton | stay | L | S | H | no-action | Page-specific skeleton; pattern is small enough to stay inline. |
| modules/events/components/event-sidebar.tsx | events | sidebar | 74 | i18n,router,local | — | — | stay | L | S | L | no-action |  |
| modules/events/components/event-switcher.tsx | events | switcher | 113 | i18n,router,local | ✓ | — | stay | L | S | M | no-action | Domain navigation. |
| modules/events/components/event-timezone-field.tsx | events | field | 74 | i18n,local | — | — | stay | L | S | M | no-action | Domain form field. |
| modules/events/components/events-empty-state.tsx | events | empty-state | 84 | i18n,local | — | empty-state-wrapper | stay | L | S | H | no-action | Uses EmptyStateCard primitive; domain wrapper stays per §15.3. |
| modules/events/components/events-mobile-row.tsx | events | row | 102 | i18n,local | ✓ | row | stay | L | S | M | no-action | Domain list row. |
| modules/events/components/events-table-columns.tsx | events | table | 123 | i18n,local | — | — | stay | L | S | M | no-action | Domain table columns. |
| modules/events/components/events-toolbar.tsx | events | toolbar | 95 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/events/create-event/components/applies-to-control.tsx | events/create-event | control | 98 | i18n | ✓ | — | stay | L | S | M | no-action | Domain form field. |
| modules/events/create-event/components/chip-button.tsx | events/create-event | button | 40 | pure | ✓ | — | stay | L | S | L | no-action |  |
| modules/events/create-event/components/create-event-footer.tsx | events/create-event | footer | 91 | i18n | ✓ | — | stay | L | S | L | no-action |  |
| modules/events/create-event/components/event-create-basics-section.tsx | events/create-event | section | 131 | i18n,local | ✓ | create-event-form-pieces | stay | L | S | M | no-action | Create-event flow piece; tightly coupled to local form state. |
| modules/events/create-event/components/event-create-date-row.tsx | events/create-event | row | 142 | i18n | ✓ | create-event-form-pieces | stay | L | S | M | no-action | Create-event flow piece; tightly coupled to local form state. |
| modules/events/create-event/components/event-create-dates-section.tsx | events/create-event | section | 114 | i18n | ✓ | create-event-form-pieces | stay | L | S | M | no-action | Create-event flow piece; tightly coupled to local form state. |
| modules/events/create-event/components/event-create-guestlist-row.tsx | events/create-event | row | 63 | i18n | ✓ | create-event-form-pieces | stay | L | S | M | no-action | Create-event flow piece; tightly coupled to local form state. |
| modules/events/create-event/components/event-create-guestlists-section.tsx | events/create-event | section | 107 | i18n | ✓ | create-event-form-pieces | stay | L | S | M | no-action | Create-event flow piece; tightly coupled to local form state. |
| modules/events/create-event/components/event-create-item-row.tsx | events/create-event | row | 116 | i18n | ✓ | create-event-form-pieces | stay | L | S | M | no-action | Create-event flow piece; tightly coupled to local form state. |
| modules/events/create-event/components/event-create-items-section.tsx | events/create-event | section | 149 | i18n | ✓ | create-event-form-pieces | stay | L | S | M | no-action | Create-event flow piece; tightly coupled to local form state. |
| modules/events/create-event/components/quick-add-tray.tsx | events/create-event | other | 28 | i18n | ✓ | — | stay | L | S | L | no-action |  |
| modules/events/create-event/components/row-actions.tsx | events/create-event | actions | 40 | pure | ✓ | — | stay | L | S | M | no-action | Domain actions block. |
| modules/events/create-event/components/section-placeholder-row.tsx | events/create-event | row | 27 | pure | ✓ | create-event-form-pieces | stay | L | S | M | no-action | Create-event flow piece; tightly coupled to local form state. |
| modules/events/create-event/components/show-day-toggle.tsx | events/create-event | other | 44 | i18n | ✓ | — | stay | L | S | L | no-action |  |
| modules/guestlists/components/custom-field-drawer.tsx | guestlists | drawer | 779 | i18n,local | — | domain-drawer | stay | L | M | M | no-action | Domain drawer with feature-specific layout; stays. Re-evaluate if drawer-primitives stabilizes. |
| modules/guestlists/components/custom-fields-tab.tsx | guestlists | tab | 442 | i18n,local | — | — | stay | L | S | M | no-action | Tab nav/panel. |
| modules/guestlists/components/guestlist-detail-panel.tsx | guestlists | panel | 725 | i18n,local | — | panel | stay | L | M | M | no-action | Domain detail panel. |
| modules/guestlists/components/guestlist-empty-state.tsx | guestlists | empty-state | 104 | i18n,local | ✓ | empty-state-wrapper | stay | L | S | H | no-action | Uses EmptyStateCard primitive; domain wrapper stays per §15.3. |
| modules/guestlists/components/guestlist-list-panel.tsx | guestlists | panel | 245 | i18n,local | ✓ | panel | stay | L | M | M | no-action | Domain detail panel. |
| modules/guestlists/components/guestlist-list-row.tsx | guestlists | row | 192 | i18n,local | ✓ | list-row | stay | L | S | M | no-action | Domain list row. |
| modules/guestlists/components/guestlist-status-badge.tsx | guestlists | badge | 24 | i18n,local | ✓ | status-badge-wrapper | stay | L | S | H | no-action | Wraps StatusBadge primitive; domain wrapper stays per §15.3. |
| modules/guestlists/components/guestlists-view.tsx | guestlists | view | 440 | i18n,local | ✓ | — | stay | L | S | M | no-action | Module view shell. |
| modules/invite/components/invitation-acceptance.tsx | invite | other | 288 | i18n,router,local | — | — | stay | L | S | L | no-action |  |
| modules/invite/components/invitation-details-card.tsx | invite | card | 77 | i18n,local | — | — | stay | L | S | M | no-action | Domain card. |
| modules/items/components/item-color-picker.tsx | items | other | 39 | local | — | — | stay | L | S | L | no-action |  |
| modules/items/components/item-detail-panel.tsx | items | panel | 480 | i18n,local | — | panel | stay | L | M | M | no-action | Domain detail panel. |
| modules/items/components/item-details-form.tsx | items | form | 150 | i18n,local | ✓ | form | stay | L | S | M | no-action | Domain form. |
| modules/items/components/item-glyph.tsx | items | glyph | 114 | pure | — | — | stay | L | S | L | no-action |  |
| modules/items/components/item-icon-picker.tsx | items | other | 45 | local | — | — | stay | L | S | L | no-action |  |
| modules/items/components/item-list-row.tsx | items | row | 173 | i18n,local | ✓ | list-row | stay | L | S | M | no-action | Domain list row. |
| modules/items/components/item-status-badge.tsx | items | badge | 23 | i18n,local | — | status-badge-wrapper | stay | L | S | H | no-action | Wraps StatusBadge primitive; domain wrapper stays per §15.3. |
| modules/items/components/items-empty-state.tsx | items | empty-state | 42 | i18n | ✓ | empty-state-wrapper | stay | L | S | H | no-action | Uses EmptyStateCard primitive; domain wrapper stays per §15.3. |
| modules/items/components/items-list-panel.tsx | items | panel | 286 | i18n,local | ✓ | panel | stay | L | M | M | no-action | Domain detail panel. |
| modules/items/components/items-view.tsx | items | view | 256 | i18n,local | ✓ | — | stay | L | S | M | no-action | Module view shell. |
| modules/workspaces/components/create-workspace-form.tsx | workspaces | form | 220 | i18n,router,local | — | form | stay | L | S | M | no-action | Domain form. |
| modules/workspaces/components/workspace-picker-row.tsx | workspaces | row | 73 | local | — | row | stay | L | S | M | no-action | Domain list row. |
| modules/workspaces/components/workspace-picker.tsx | workspaces | other | 202 | i18n,router,local | — | — | stay | L | S | L | no-action |  |
| modules/workspaces/activity/components/activity-empty-state.tsx | workspaces/activity | empty-state | 55 | i18n | ✓ | empty-state-wrapper | stay | L | S | H | no-action | Uses EmptyStateCard primitive; domain wrapper stays per §15.3. |
| modules/workspaces/activity/components/activity-filter-bar.tsx | workspaces/activity | filter | 439 | i18n,local | — | — | stay | L | S | M | no-action | Domain filter/toolbar. |
| modules/workspaces/activity/components/activity-filter-sheet.tsx | workspaces/activity | filter | 53 | i18n,local | — | — | stay | L | S | M | no-action | Domain filter/toolbar. |
| modules/workspaces/activity/components/activity-row.tsx | workspaces/activity | row | 328 | i18n,router,local | ✓ | row | stay | L | S | M | no-action | Domain list row. |
| modules/workspaces/activity/components/activity-timeline.tsx | workspaces/activity | list | 62 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/billing-interval-toggle.tsx | workspaces/billing | other | 55 | i18n | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/billing-page-skeleton.tsx | workspaces/billing | skeleton | 58 | pure | ✓ | skeleton | stay | L | S | H | no-action | Page-specific skeleton; pattern is small enough to stay inline. |
| modules/workspaces/billing/components/billing-status-badge.tsx | workspaces/billing | badge | 60 | i18n,local | ✓ | status-badge-wrapper | stay | L | S | H | no-action | Wraps StatusBadge primitive; domain wrapper stays per §15.3. |
| modules/workspaces/billing/components/billing-success-confirmed.tsx | workspaces/billing | other | 137 | i18n,router,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/billing-success-pending.tsx | workspaces/billing | other | 121 | i18n,router,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/billing-success-surface.tsx | workspaces/billing | surface | 290 | pure | ✓ | — | stay | L | S | M | no-action | Domain surface composition. |
| modules/workspaces/billing/components/canceling-notice.tsx | workspaces/billing | banner | 63 | i18n | ✓ | banner | stay | L | S | H | no-action | Uses AlertMessage primitive; correct domain wrapper per §15.3. |
| modules/workspaces/billing/components/change-plan-modal-content.tsx | workspaces/billing | content | 373 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/change-plan-modal.tsx | workspaces/billing | dialog | 207 | i18n,local | ✓ | — | stay | L | M | M | no-action | Form/membership dialog with domain content; not a ConfirmDialog candidate. |
| modules/workspaces/billing/components/current-plan-card.tsx | workspaces/billing | card | 342 | i18n,local | ✓ | — | stay | L | S | M | no-action | Domain card. |
| modules/workspaces/billing/components/downgrade-warning.tsx | workspaces/billing | banner | 97 | i18n | ✓ | banner | stay | L | S | H | no-action | Uses AlertMessage primitive; correct domain wrapper per §15.3. |
| modules/workspaces/billing/components/enterprise-plan-card.tsx | workspaces/billing | card | 106 | i18n,local | ✓ | — | stay | L | S | M | no-action | Domain card. |
| modules/workspaces/billing/components/feature-comparison-accordion.tsx | workspaces/billing | accordion | 70 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/feature-comparison-table.tsx | workspaces/billing | table | 65 | i18n,local | ✓ | — | stay | L | S | M | no-action | Domain table columns. |
| modules/workspaces/billing/components/free-limits-reaching-banner.tsx | workspaces/billing | banner | 47 | i18n | ✓ | banner | stay | L | S | H | no-action | Uses AlertMessage primitive; correct domain wrapper per §15.3. |
| modules/workspaces/billing/components/invoice-list.tsx | workspaces/billing | list | 94 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/invoice-row.tsx | workspaces/billing | row | 95 | i18n,local | ✓ | row | stay | L | S | M | no-action | Domain list row. |
| modules/workspaces/billing/components/over-limit-banner.tsx | workspaces/billing | banner | 65 | i18n | ✓ | banner | stay | L | S | H | no-action | Uses AlertMessage primitive; correct domain wrapper per §15.3. |
| modules/workspaces/billing/components/past-due-banner.tsx | workspaces/billing | banner | 74 | i18n | ✓ | banner | stay | L | S | H | no-action | Uses AlertMessage primitive; correct domain wrapper per §15.3. |
| modules/workspaces/billing/components/payment-and-invoices-section.tsx | workspaces/billing | section | 104 | i18n,router,local | ✓ | section | stay | L | S | M | no-action | Domain section. |
| modules/workspaces/billing/components/pending-change-notice.tsx | workspaces/billing | banner | 29 | i18n | ✓ | banner | stay | L | S | H | no-action | Uses AlertMessage primitive; correct domain wrapper per §15.3. |
| modules/workspaces/billing/components/plan-card.tsx | workspaces/billing | card | 285 | i18n,local | ✓ | — | stay | L | S | M | no-action | Domain card. |
| modules/workspaces/billing/components/plan-limit-upgrade-prompt.tsx | workspaces/billing | other | 59 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/portal-retry-alert.tsx | workspaces/billing | other | 33 | i18n | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/billing/components/read-only-billing-notice.tsx | workspaces/billing | banner | 16 | i18n | ✓ | banner | stay | L | S | H | no-action | Uses AlertMessage primitive; correct domain wrapper per §15.3. |
| modules/workspaces/billing/components/usage-limit-row.tsx | workspaces/billing | row | 119 | i18n,local | ✓ | row | stay | L | S | M | no-action | Domain list row. |
| modules/workspaces/billing/components/usage-summary-panel.tsx | workspaces/billing | panel | 81 | i18n,router,local | ✓ | panel | stay | L | M | M | no-action | Domain detail panel. |
| modules/workspaces/invitations/components/invitation-detail-drawer.tsx | workspaces/invitations | drawer | 478 | i18n,router,local | — | domain-drawer | stay | L | M | M | no-action | Domain drawer with feature-specific layout; stays. Re-evaluate if drawer-primitives stabilizes. |
| modules/workspaces/invitations/components/invitation-event-access-editor.tsx | workspaces/invitations | other | 376 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/invitations/components/invite-member-dialog.tsx | workspaces/invitations | dialog | 423 | i18n,local | — | — | stay | L | M | M | no-action | Form/membership dialog with domain content; not a ConfirmDialog candidate. |
| modules/workspaces/members/components/member-activity-tab.tsx | workspaces/members | tab | 371 | i18n,local | ✓ | — | stay | L | S | M | no-action | Tab nav/panel. |
| modules/workspaces/members/components/member-detail-drawer.tsx | workspaces/members | drawer | 165 | i18n,router,local | ✓ | domain-drawer | stay | L | M | M | no-action | Domain drawer with feature-specific layout; stays. Re-evaluate if drawer-primitives stabilizes. |
| modules/workspaces/members/components/member-details-tab.tsx | workspaces/members | tab | 256 | i18n,local | ✓ | — | stay | L | S | M | no-action | Tab nav/panel. |
| modules/workspaces/members/components/member-event-access-card.tsx | workspaces/members | card | 334 | i18n,local | ✓ | — | stay | L | S | M | no-action | Domain card. |
| modules/workspaces/members/components/members-list-table.tsx | workspaces/members | table | 297 | i18n,local | ✓ | — | stay | L | S | M | no-action | Domain table columns. |
| modules/workspaces/members/components/members-list-toolbar.tsx | workspaces/members | toolbar | 260 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/members/components/members-page-context.tsx | workspaces/members | other | 35 | local | — | — | stay | L | S | L | no-action |  |
| modules/workspaces/members/components/members-page-header.tsx | workspaces/members | header | 43 | i18n,local | ✓ | — | stay | L | S | M | no-action | Domain header. |
| modules/workspaces/roles/components/permission-draft-editor.tsx | workspaces/roles | other | 347 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/roles/components/role-badges.tsx | workspaces/roles | other | 34 | i18n | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/roles/components/role-create-drawer.tsx | workspaces/roles | drawer | 374 | i18n,router,local | ✓ | domain-drawer | stay | L | M | M | no-action | Domain drawer with feature-specific layout; stays. Re-evaluate if drawer-primitives stabilizes. |
| modules/workspaces/roles/components/role-delete-action.tsx | workspaces/roles | other | 199 | i18n,router,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/roles/components/role-detail-assigned-users-tab.tsx | workspaces/roles | tab | 497 | i18n,router,local | ✓ | — | stay | L | S | M | no-action | Tab nav/panel. |
| modules/workspaces/roles/components/role-detail-drawer.tsx | workspaces/roles | drawer | 325 | i18n,router,local | ✓ | domain-drawer | stay | L | M | M | no-action | Domain drawer with feature-specific layout; stays. Re-evaluate if drawer-primitives stabilizes. |
| modules/workspaces/roles/components/role-detail-overview-tab.tsx | workspaces/roles | tab | 275 | i18n,local | ✓ | — | stay | L | S | M | no-action | Tab nav/panel. |
| modules/workspaces/roles/components/role-detail-permissions-tab.tsx | workspaces/roles | tab | 122 | i18n,router,local | ✓ | — | stay | L | S | M | no-action | Tab nav/panel. |
| modules/workspaces/roles/components/roles-settings-filters.tsx | workspaces/roles | other | 214 | i18n,local | ✓ | — | stay | L | S | L | no-action |  |
| modules/workspaces/roles/components/roles-settings-header.tsx | workspaces/roles | header | 51 | i18n,router,local | ✓ | — | stay | L | S | M | no-action | Domain header. |
| modules/workspaces/roles/components/roles-settings-table.tsx | workspaces/roles | table | 231 | i18n,router,local | ✓ | — | stay | L | S | M | no-action | Domain table columns. |
| modules/workspaces/settings/components/deactivate-workspace-dialog.tsx | workspaces/settings | dialog | 130 | i18n,local | ✓ | — | stay | L | M | M | no-action | Form/membership dialog with domain content; not a ConfirmDialog candidate. |
| modules/workspaces/settings/components/time-region-section.tsx | workspaces/settings | section | 481 | i18n,local | ✓ | section | stay | L | S | M | no-action | Domain section. |
| modules/workspaces/settings/components/transfer-ownership-settings-dialog.tsx | workspaces/settings | dialog | 237 | i18n,local | ✓ | — | stay | L | M | M | no-action | Form/membership dialog with domain content; not a ConfirmDialog candidate. |
| modules/workspaces/settings/components/workspace-logo-control.tsx | workspaces/settings | control | 190 | i18n,local | ✓ | — | stay | L | S | M | no-action | Domain form field. |
| modules/workspaces/settings/components/workspace-settings-form.tsx | workspaces/settings | form | 270 | i18n,local | ✓ | form | stay | L | S | M | no-action | Domain form. |
| modules/events/create-event/components/create-event-status-pill.tsx | events/create-event | pill | 51 | i18n,local | — | meta-pill | no-action | L | S | M | no-action | Uses useRouteShell — extraction requires shell decorator or render-slot refactor (storybook-hardening §6.2). Stays in dashboard. |
