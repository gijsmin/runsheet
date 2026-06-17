# Validation: 0005 - Workspace Settings

Source spec: `./docs/specs/0005-workspace-settings.md`
Task dir: `./docs/tasks/0005-workspace-settings/` (01–08 + implementation-handoff)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `workspaces/workspace/resolvers.integration.test.ts` (updateWorkspace authz/validation/metadata). Backend authorization for every write is enforced and tested. All differences are spec drift or deliberate later-spec evolution (time/region → 0016; danger zone → 0014/0015). Findings are Low.

## Scope reviewed

`routes/_app/$workspaceSlug/settings/{route,index}.tsx`; `modules/workspaces/settings/components/{workspace-settings-index-page,workspace-settings-form,slug-change-confirm-dialog,workspace-logo-control,time-region-section,danger-zone-section}.tsx`; `settings/hooks/{use-workspace-settings-form,use-time-region-form}.ts`; `settings/lib/{workspace-settings-autosave,settings-route-shell,deactivate-workspace-confirmation}.ts` (+tests); `settings/api/*`; `components/form/{use-autosave-form,form}.tsx`; `lib/form-errors.ts`; `graphql/{fragments/workspace-settings,mutations/update-workspace}`; backend `workspaces/mutations/update-workspace.ts`, `workspaces/workspace/{activity,patches}.ts`, `files/mutations/set-workspace-logo.ts`, `invitations/.../accept-workspace-invitation.ts`; `packages/validation/{workspace,reserved-slugs}.ts`; `i18n/.../workspace-settings.ts`.

## Spec/task implementation matrix

| Spec item | Status | Evidence | Notes |
|---|---|---|---|
| AC1: Settings page at /:slug/settings behind 0002 boundary | Implemented | `settings/route.tsx` (Outlet) + `index.tsx` | layout route so 0007 roles child mounts under it |
| AC2: Rename via autosave; `workspace.updated {field:{from,to}}` activity | Implemented | `name-row.tsx`→commitField; `update-workspace.ts` records inside tx; test asserts metadata | |
| AC3: Slug autosave after destructive-URL confirm; invitation links remain valid | Implemented | `SlugChangeConfirmDialog`; accept uses `findByTokenHash` (not slug) | dialog copy differs (DIFF-1) |
| AC4: Logo attach/replace/remove via 0004 flow | Implemented | `workspace-logo-control.tsx` + `set-workspace-logo.ts` (link/unlink in tx) | |
| AC5: No-permission → read-only, no Save/footer | Implemented | `canUpdate` gates; backend FORBIDDEN (test:497-519) | frontend gate is convenience |
| AC6: Time & region editable/read-only, AT-announced | Implemented | `time-region-section.tsx` (interactive, owned by 0016) | spec described placeholders → superseded (DIFF-2) |
| AC7: Deactivate Owner-only, typed-name confirm, reversible | Implemented | `danger-zone-section.tsx` (owned by 0015) | out of 0005 core scope |
| AC8: slug collision/invalid → field error; unknown → generic toast | **Partial** | field errors via `form-errors.ts`; unknown → **inline root alert** not toast | DIFF-3 |
| AC9: activity never contains tokens/hashes/URLs/file content | Implemented | `workspace/activity.ts` {field:{from,to}}; logo via 0004 file.linked (file_id only) | |
| AC10: copy localized under `workspaceSettings.*` | Implemented | `locales/en/workspace-settings.ts` | |
| AC11: layout/spacing match design | **Unclear** | Storybook stories + manual handoff | visual fidelity not code-verifiable |
| Slug confirm neutral primitive; Escape=Cancel restores prior slug | Implemented | `ConfirmDialog`; `cancelPendingSubmission`→resetField | |
| No-op autosave sends no mutation; backend no-ops w/o activity | Implemented | autosave decision 'noop'; `update-workspace.ts:49-52` early return | |
| Validation mirrors 0001 (name 1-80, slug 1-60, reserved/unique) | Implemented | shared `@runsheet/validation` + backend SLUG_RESERVED/TAKEN | RHF omits reserved check; autosave catches pre-send (CQ-4) |
| Breadcrumb 'Settings', ≤2 crumbs | Implemented | `settings-route-shell.ts` | |

## Implementation vs spec differences

- **DIFF-1 — Slug-change dialog body differs from spec's literal copy** but adds a `UrlSlugPreview` (old vs new URL) + the invitation-links line. *Both acceptable* — clearer; update spec L262.
- **DIFF-2 — Time & region is fully interactive** (owned by 0016), not disabled placeholders. *Spec outdated* (0005 audit note already cross-references 0016).
- **DIFF-3 — Unknown identity-autosave errors render an inline root `AlertMessage`, not a toast** (logo failures + slug-success do toast). *Both acceptable* (arguably clearer) — align spec AC8/handoff or add a toast. See Open Q.
- **DIFF-4 — Danger zone hosts Transfer/Leave/Deactivate** (0014/0015), not a disabled "Delete workspace" placeholder. *Spec/task outdated.*

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (type-safety) — Unsound cast `(settingsWorkspace ?? activeWorkspace) as WorkspaceSettingsRecord`.** `ActiveWorkspace` lacks `defaultLocale`/`startOfWeek`. `workspace-settings-index-page.tsx:25-27,61`. Safe today (form reads only name/slug/perms/logo; TimeRegionSection gated on `settingsWorkspace`), but defeats the type checker. **Rec:** narrow to an `IdentityWorkspace` type or render the form only when `settingsWorkspace` exists. Small change.
- **CQ-2 (dead-code) — `shouldOpenWorkspaceSlugChangeDialog` exported + tested but unused;** real gating is `requiresConfirmation = (field === 'slug')` in `useAutosaveForm`. `workspace-settings-autosave.ts:92-103`. **Rec:** remove the helper + its test (gives false coverage), or make it the single source of truth. Small change.
- **CQ-3 (performance) — `WorkspaceSettingsFragment` over-selects `...FileFields` for the logo** (UI uses only `logo.url` + truthiness). Minor over-fetch on every settings load/mutation. **Rec:** slim to `{id,url}` or accept the shared-fragment reuse. Small change.
- **CQ-4 (readability) — Reserved-slug check lives only in the autosave decision, not the RHF schema** (format-only). Enforced (autosave returns invalid + backend SLUG_RESERVED) but split across two validators. **Rec:** fold `isReservedWorkspaceSlug` into the RHF superRefine or add a pointer comment. Small change.

## Test coverage findings

- **Existing:** `workspace-settings-autosave.test.ts` (noop/single-field/invalid/reserved), `form-errors.test.ts`, `use-autosave-form.test.ts`; backend `resolvers.integration.test.ts` (malformed/reserved/partial/collision/authz/isolation), `patches.test.ts`, `slug.test.ts`; Storybook stories for all components.
- **Missing:** assertion that an unknown identity error renders the root inline alert vs toast (DIFF-3); confirm `set-workspace-logo` file.linked/unlinked + logoFileId integration coverage lives in the files module.
- **Weak:** the autosave test covers `shouldOpenWorkspaceSlugChangeDialog`, which is unused (CQ-2), so it protects nothing; the real slug-confirmation path (`requiresConfirmation`) has no direct unit test.
- **Edge:** concurrent autosave blocks all fields while `savingField!==null` (safe, stricter than spec); post-confirm SLUG_TAKEN draft retention (only the mapper is tested); Escape-restore handler not unit-tested.

## Dead code and duplication

- Dead: `shouldOpenWorkspaceSlugChangeDialog` (CQ-2).
- Duplication: two parallel autosave hooks (identity vs time/region) share near-identical plumbing over `useAutosaveForm` — acceptable; only consolidate if a third settings form appears.

## Readability, comments, and JSDoc

- `workspace-settings-index-page.tsx:25-27,61` — the union + second `as` cast obscures the identity-only invariant; introduce a small `IdentityWorkspace` type (ties to CQ-1).
- `workspace-settings-autosave.ts` reserved-slug branch — add a comment in the RHF schema pointing to the autosave decision, or unify (ties to CQ-4).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** every write gated by `requireWorkspacePermission(ctx, workspaceId, 'workspace.update')`; UNAUTHENTICATED + FORBIDDEN (viewer) tested. Frontend `canUpdate` is convenience-only.
- **SEC-2 (workspace-isolation):** workspaceId from verified membership; cross-workspace update → NOT_FOUND (tested); `setWorkspaceLogo` verifies file kind + matching workspaceId before linking.
- **SEC-3 (transaction):** state change + activity co-transactional for identity + logo; `guardUploadedActive` inside tx prevents linking a concurrently-deleted file.
- **SEC-4 (data-consistency):** activity exposes only field diffs + file_id; slug changes don't invalidate token-bound invitations (`findByTokenHash`).

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** CQ-1 (replace the `as WorkspaceSettingsRecord` cast with a narrowed type); CQ-2 (remove or wire in the unused slug-dialog helper); DIFF-3 (decide toast vs inline alert and align code or spec).
3. **Nice to have:** CQ-3 (slim logo fragment), CQ-4 (unify reserved-slug validation), add a field-vs-root error-routing helper test if DIFF-3 → toast.
4. **Spec/documentation updates:** slug-dialog copy (DIFF-1); mark Task 06 superseded by 0016 + 0014/0015 (DIFF-2/4); update AC8/handoff to the shipped inline-alert UX (DIFF-3); the handoff still describes a removed "Delete workspace…" placeholder.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **AC8 / DIFF-3:** Unknown identity-autosave errors currently render an inline root alert; the spec/handoff said a generic toast (logo + slug-success do toast). Is the inline alert the intended UX, or should name/slug autosave failures also toast?
2. **DIFF-1:** Keep the spec's literal slug-warning copy, or record the implemented old/new URL preview as canonical?
