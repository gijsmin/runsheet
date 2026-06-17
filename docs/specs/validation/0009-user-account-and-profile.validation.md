# Validation: 0009 - User Account and Profile

Source spec: `./docs/specs/0009-user-account-and-profile.md`
Task dir: `./docs/tasks/0009-user-account-and-profile/` (01–11)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `update-me.integration.test.ts` (unauth/trim/whitespace/120-121/timezone/language/atomic/cross-user-isolation/no-activity). `updateMe` is correctly self-scoped (no user-id field in the SDL). The account dialog was built for placeholder tabs that later specs (0011/0012/0017/0019/0023) filled — leaving **dead "Coming soon" scaffolding** (CQ-1). All findings Low.

## Scope reviewed

Backend `users/{mutations/update-me,queries/me,fields,mapper,resolvers}.ts`, `auth/{mapper,types}.ts`, `files/mutations/set-user-avatar.ts`, `core/graphql/guards.ts`; `users.repo.ts`, `schema/users.ts`; `packages/validation/{auth,shared-fields}.ts`; dashboard `routes/_app/route.tsx`, `modules/account/{lib,hooks,components,api}/*` (account-dialog, profile-tab, name/email/language/timezone fields, avatar-control, tab-coming-soon), `graphql/{mutations/update-me,fragments/user}`, `components/shell/user-menu.tsx`; `i18n/account.ts`; tests above.

## Spec/task implementation matrix

| Item | Status | Evidence | Notes |
|---|---|---|---|
| Task 01: `updateMe` SDL + resolver (trim, whitespace→null, caller-scoped, IANA validation, language enum) | Implemented | `update-me.ts:33-53`; `validation/auth.ts:46-65`; Intl validation :17-25 | partial patch from defined fields only |
| Task 01: `users.language` enum + timezone column | Implemented | `schema/users.ts:13,28-29` | schema in packages/database (not apps/api/src/db) |
| Task 01: `users.repo.updateFields` | Implemented | `users.repo.ts:147-171` | empty patch short-circuits to a read (updatedAt untouched) |
| Task 02: `UpdateMeMutation` + `useUpdateMe`; no new query doc | Implemented | `graphql/mutations/update-me.ts`; `use-update-me.ts` | reads via `UserFieldsFragment` on bootstrap |
| Task 03: global mount + `accountDialogSearchSchema` + open/close/setTab | Implemented | `routes/_app/route.tsx:12-30`; `account-dialog-search.ts:32-56` | child routes use `stripSearchParams` so account is preserved |
| AC3: close strips only account key | Implemented | `account-dialog-search.ts:51-56`; router :47-52 | |
| AC5/Task 08: user-menu Account opens dialog in place | Implemented | `user-menu.tsx:95-102` | no `/account` route |
| AC6/Task 05: name edit + persist; chip reflects new name | **Different** | `use-profile-form.ts:117-190`; `profile-tab.tsx:75-117` | explicit **Save flow** (sticky dirty footer), not autosave (DIFF-1) |
| AC6a: language + timezone autosave + returned via me | Implemented | language/timezone fields; persisted on save, returned via bootstrap | behaves correctly |
| AC7: avatar attach/replace/remove via 0004 | Implemented | `avatar-control.tsx:56-89`; `use-set-user-avatar.ts` | |
| AC8: email read-only, no verified badge | **Different** | `email-field.tsx:62-191` editable → `requestEmailChange` (0023) + Verified badge (0017) | superseded (DIFF-2) |
| AC9: four non-Profile tabs are Coming-soon placeholders | **Different** | all four now real (0011/0012/0023 + email prefs) | Coming-soon scaffolding dead (DIFF-3/CQ-1) |
| AC10: dialog renders with no active workspace | Implemented | mounted at `_app` above `$workspaceSlug` | |
| AC11: no new permission keys / activity rows | Implemented | `update-me.ts` no activity; test:236-251 | |
| AC12/AC13: reject unauth + name >120; whitespace→null | Implemented | `validation/auth.ts:46-51`; tests | |
| Task 10/11: backend + dashboard tests | Implemented | `update-me.integration.test.ts:37-252`; account lib tests | |

## Implementation vs spec differences

- **DIFF-1 — Explicit Save-footer flow, not autosave-on-blur/Enter.** Coherent: scopes `updateMe` to dirty fields, normalizes whitespace→null, refetches bootstrap. *Spec outdated* — update §UI Notes/AC6.
- **DIFF-2 — Email is editable (→ `requestEmailChange`, 0023) + shows a Verified badge (0017).** *Spec outdated* — 0009's read-only/no-badge decision was superseded by shipped specs.
- **DIFF-3 — All four placeholder tabs are real** (0011/0012/0023 + email prefs); Coming-soon shell is dead (CQ-1). *Spec outdated.*
- **DIFF-4 — `openAccountDialog` uses `replace:false`** (Back closes the dialog) vs task 03's `replace:true`. *Both acceptable* — documented inline; close/setTab still use `replace:true`.
- **DIFF-5 — Per-field helper copy dropped** (120-char limit, language/timezone helpers); the i18n keys exist but are unconsumed. *Spec outdated* — render the copy or drop the keys (CQ-2). See Open Q.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (dead-code) — Coming-soon scaffolding is unreachable.** `account-tab-panel.tsx:23` (`<TabComingSoon/>`) is unreachable (all five tabs handled above; `active` narrows to `never`); `account-tab-nav.tsx` `PLACEHOLDER_TABS=[]` so `isPlaceholder()` is always false → both badge blocks dead; `tab-coming-soon.tsx` only referenced by the dead branch. **Rec:** remove the branch + import, delete `tab-coming-soon.tsx`, remove `PLACEHOLDER_TABS`/`isPlaceholder` + badge blocks. Small change.
- **CQ-2 (dead-code) — Unused `account.*` i18n keys:** `tabs.comingSoon`, `placeholders.comingSoon.*`, `tabs.google.subtitle`, `profile.{firstName,lastName,language,timezone}.helper`, `profile.timezone.unset`. **Rec:** prune after deciding DIFF-5; remove comingSoon/google.subtitle with CQ-1. Small change.
- **CQ-3 (readability) — `LanguageField onValueChange` only calls `onChange` when `next==='EN'`** (the sole MVP value); a second enum value later would silently be dropped. `language-field.tsx:36-38`. **Rec:** drive off the `Language` enum when a second language ships. Small change.
- **CQ-4 (error-handling) — `useProfileForm` mixes `updateMe` + `requestEmailChange` in one submit;** if profile succeeds but the email request fails, the profile change persists but the footer stays dirty and only the email error shows. `use-profile-form.ts:143-178`. Partial-success UX edge (no corruption). **Rec:** reset the profile portion (or message "profile saved, email change failed"). This is more a 0023 concern. Small change.

## Test coverage findings

- **Existing:** `update-me.integration.test.ts` (full matrix incl. cross-user isolation + no-activity); `validation/auth.test.ts`; dashboard `account-dialog-search.test.ts`, `profile-form-helpers.test.ts`, `account-error-map.test.ts`, `avatar-file-validation.test.ts`.
- **Missing:** `updateMe({})` empty-patch no-op (repo short-circuit at `users.repo.ts:157-164`) untested; language round-trip via a separate `me` query (only read off the `updateMe` payload).
- **Weak:** `mapRequestEmailChangeError` distinguishes sameAsCurrent vs invalidEmail via `/differ/i` on the backend message (couples to copy) — a 0023 concern surfaced here.
- **Edge:** empty-patch short-circuit; timezone 64/65-char boundary; concurrent avatar link race (covered by 0004).
- **Recommended:** add an `updateMe({})` no-op integration case; optionally a timezone length-boundary validation test.

## Dead code and duplication

- Dead: Coming-soon branch + `tab-coming-soon.tsx` (CQ-1); unused `account.*` keys (CQ-2).

## Readability, comments, and JSDoc

- `profile-tab.tsx:14-18` — the accurate "explicit Save flow" comment conflicts with the spec's autosave text; update the spec (DIFF-1).
- `account-dialog-router.ts:16-29` — expand the `replace:false` comment to note the deliberate divergence from task 03 (Back-closes-dialog).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** `updateMe` operates only on `ctx.user.id`; `UpdateMeInput` has no user-id field — cross-user isolation tested (`:211-234`).
- **SEC-2 (workspace-isolation):** `updateMe`/`setUserAvatar` are user-scoped (no workspace check needed); avatar files scoped to `files.user_id = caller` with null workspace/event.
- **SEC-3 (transaction):** `setUserAvatar` guards file activeness + FK link in one tx with a repo `WHERE EXISTS` re-check (closes the link-deleted-file race); `updateMe` is a single-row patch.
- **SEC-4 (validation):** timezone validated by zod + `Intl.DateTimeFormat`; names length-capped; Drizzle parameterized.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** remove the dead Coming-soon code (CQ-1) and update the spec to reconcile shipped reality (autosave→Save-footer DIFF-1; email editable + verified badge DIFF-2; placeholder tabs filled DIFF-3) as historical/superseded.
3. **Nice to have:** resolve DIFF-5 (render helper copy or drop keys, CQ-2); add the empty-patch no-op test; expand the `replace:false` comment; reconsider `mapRequestEmailChangeError`'s regex coupling (0023).
4. **Spec/documentation updates:** DIFF-1/2/3 as above; note `replace:false` for open is intentional; i18n moved to per-namespace files; DB schema/repos in packages/database.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-5:** Was dropping the per-field helper copy (120-char limit, language/timezone helpers) an intentional simplification, or should the helper text render as the design specified? (The i18n keys exist but are unconsumed.)
2. **Avatar size:** the client validator enforces **4 MB** (`avatar-file-validation.ts:15`) while the backend `FILE_MAX_BYTES` is **5 MB**, so a 4–5 MB image is rejected client-side though the backend would accept it. Confirm the 4 MB client tightening is intended.
