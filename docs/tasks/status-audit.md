# Spec & Task Status Audit

> **Superseded (2026-06-18, WP-23).** This 2026-05-21 audit covered only specs
> 0001–0023. The current, authoritative implementation status — including the later
> 0024–0036 slices and the WP-01…WP-28 roadmap work — lives in
> [`docs/specs/validation/0000-implementation-progress.md`](../specs/validation/0000-implementation-progress.md).
> Each spec's own `## Status` header is the per-spec source of truth. The snapshot
> below is retained for history only.

**Audit date:** 2026-05-21
**Audited by:** Claude Code, on behalf of the current Runsheet workspace owner.
**Scope:** All specs in [docs/specs/](../specs/) and every task directory in
[docs/tasks/](.). The audit compared each spec's acceptance criteria,
data model, GraphQL/API, dashboard, and test plan against the current
codebase (schema, migrations, modules, resolvers, repositories, routes,
dashboard components, tests).

## Verification commands run

| Command | Result |
| --- | --- |
| `pnpm typecheck` | passed (7 packages, all cache or rebuild OK) |
| `pnpm codegen:check` | passed; no drift in `apps/api/generated`, `apps/dashboard/graphql-env.d.ts`, or `apps/dashboard/src/routeTree.gen.ts` |
| `git status --short -- apps/api/generated apps/dashboard/graphql-env.d.ts apps/dashboard/src/routeTree.gen.ts` | clean |
| `pnpm test`, `pnpm test:integration` | not run (integration tests need `TEST_DATABASE_URL` and are intentionally out of scope for this docs-only audit; presence of `.integration.test.ts` files in each domain module is treated as evidence) |

## Status classification used

- `shipped` — implementation satisfies the spec's acceptance criteria with code and tests landed in `main`.
- `shipped-with-gaps` — main implementation is present and usable, but one or more acceptance criteria, tests, docs, or manual QA items are outstanding.
- `partial` — meaningful implementation exists but the feature is not complete enough to be considered shipped.
- `not-started` — no meaningful implementation exists.
- `skipped` — intentionally skipped or superseded, with documentation.

## Totals

| Status | Count |
| --- | --- |
| `shipped` | 20 |
| `shipped-with-gaps` | 2 |
| `partial` | 0 |
| `not-started` | 0 |
| `skipped` | 0 |
| Total specs audited | 22 |

(Spec numbering skips `0003`; that slot was retired before this audit and there is no `0003-*.md` file to audit.)

## Spec status table

| Spec | Pre-audit status | Audited status | Notes |
| --- | --- | --- | --- |
| [0001-core-foundation.md](../specs/0001-core-foundation.md) | shipped | `shipped` | Foundation already implemented; updated to add audit-notes block. |
| [0002-dashboard-shell-and-workspace-navigation.md](../specs/0002-dashboard-shell-and-workspace-navigation.md) | shipped | `shipped` | Shell refactored to RouteShell pattern; spec retains historical context. |
| [0004-files-and-media.md](../specs/0004-files-and-media.md) | shipped | `shipped` | Files module + upload flow + dashboard wiring + tests landed. |
| [0005-workspace-settings.md](../specs/0005-workspace-settings.md) | shipped | `shipped` | Settings layout + identity form + danger zone + i18n + tests landed. |
| [0006-workspace-members-and-invitations.md](../specs/0006-workspace-members-and-invitations.md) | shipped | `shipped` | Members list/drawer/dialogs + event-access editor + activity tab landed. |
| [0007-workspace-roles-and-permissions.md](../specs/0007-workspace-roles-and-permissions.md) | shipped | `shipped` | Roles surface + permission editor + assign user + delete/restore landed. |
| [0008-workspace-invitation-event-grants.md](../specs/0008-workspace-invitation-event-grants.md) | shipped | `shipped` | Event grants on invite + accept materialization + dashboard editor + tests. |
| [0009-user-account-and-profile.md](../specs/0009-user-account-and-profile.md) | shipped | `shipped` | `updateMe` + global account dialog + Profile tab + avatar + tests. |
| [0010-transactional-email-infrastructure.md](../specs/0010-transactional-email-infrastructure.md) | shipped | `shipped` | Email package + outbox/worker + sensitive token encryption + tests. |
| [0011-password-reset-and-password-change.md](../specs/0011-password-reset-and-password-change.md) | shipped | `shipped` | password_resets + request/reset/change + rate limits + dashboard pages. |
| [0012-session-management.md](../specs/0012-session-management.md) | shipped | `shipped` | Active sessions read + revoke + revoke-all-others + dashboard card. |
| [0013-workspace-activity-feed.md](../specs/0013-workspace-activity-feed.md) | shipped | `shipped` | `workspaceActivity` query + activity page + sidebar entry + tests. |
| [0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md) | shipped | `shipped` | `leaveWorkspace` + `transferWorkspaceOwnership` + dialogs + activity. |
| [0015-workspace-deactivation-and-deletion.md](../specs/0015-workspace-deactivation-and-deletion.md) | shipped | `shipped` | Deactivate + restore + closed route + danger zone + email. |
| [0016-workspace-default-preferences.md](../specs/0016-workspace-default-preferences.md) | in progress | **`shipped-with-gaps`** | Code-complete; DB-backed integration verification + manual QA still pending (task 13). |
| [0017-email-verification.md](../specs/0017-email-verification.md) | approved | **`shipped`** | `email_verified_at` + `email_verifications` + request/verify mutations + landing route + Profile-tab badge. |
| [0018-google-oauth-social-sign-in.md](../specs/0018-google-oauth-social-sign-in.md) | draft (implementation-ready) | **`shipped`** | OAuth start/callback + identity linking + disconnect + login/register/invitation buttons + avatar import. |
| [0019-transactional-email-preferences.md](../specs/0019-transactional-email-preferences.md) | draft (approved-ready) | **`shipped`** | `email_preferences` + catalog + GraphQL surface + enqueue enforcement + unsubscribe token + Notifications tab. |
| [0020-billing-and-subscription-mvp.md](../specs/0020-billing-and-subscription-mvp.md) | approved (implementation-ready) | **`shipped`** | `workspace_billing` + Stripe Checkout/Portal/Webhook + cancel/reactivate/change-plan + 6 billing emails + dashboard billing/upgrade/plans + change-plan modal. |
| [0021-csrf-hardening.md](../specs/0021-csrf-hardening.md) | approved | **`shipped-with-gaps`** | Bootstrap route + cookie + middleware + urql exchange + tests landed; `CSRF_MODE` deliberately remains `"report-only"` per the spec's rollout plan. |
| [0022-plan-limits-and-enforcement.md](../specs/0022-plan-limits-and-enforcement.md) | approved (implementation-ready) | **`shipped`** | Entitlements service + per-mutation enforcement + recompute worker + plan-downgrade helper + upgrade prompts + downgrade modal. |
| [0023-account-email-change.md](../specs/0023-account-email-change.md) | approved | **`shipped`** | `email_change_requests` + request/confirm/cancel mutations + REST cancel route + 2 email templates + Profile tab dialog + `/verify-email?intent=email_change` branch + `/cancel-email-change` landing route. |

## `shipped-with-gaps` — remaining items

### docs/specs/0016-workspace-default-preferences.md

- DB-backed integration verification with `TEST_DATABASE_URL` not yet logged
  (see [docs/tasks/0016-workspace-default-preferences/README.md §Remaining Closeout Blockers](0016-workspace-default-preferences/README.md)).
- Task 13 manual QA pass is still `pending`
  ([13-manual-qa.md](0016-workspace-default-preferences/13-manual-qa.md)).

### docs/specs/0021-csrf-hardening.md

- `apps/api/src/app/security/csrf.ts` still sets
  `CSRF_MODE = "report-only"`. The enforce-mode flip described in the
  spec's §Rollout/Migration Notes is a deliberate follow-up PR; not a
  missing implementation.

## `partial`, `not-started`, `skipped`

None.

## Implemented but undocumented

Spot-checks during the audit found no shipped product feature that lacks
a spec or task directory. The codebase contains some forward-looking
infrastructure (event detail route placeholder, attendee/guestlist/order
entitlement stubs) but each is either:

1. covered by an existing spec's scope note (event detail placeholder is
   acknowledged in [0002](../specs/0002-dashboard-shell-and-workspace-navigation.md));
   or
2. introduced by an existing spec as an enforcement seam that lights up
   when a future, unrelated spec ships the consuming mutation (per
   [0022](../specs/0022-plan-limits-and-enforcement.md)).

## Recommended follow-up order

1. **0016 closeout** — run the DB-backed integration verification and
   complete the manual QA pass in
   [docs/tasks/0016-workspace-default-preferences/13-manual-qa.md](0016-workspace-default-preferences/13-manual-qa.md).
   Once both are logged, flip the spec to `shipped`.
2. **0021 CSRF enforce-mode rollout** — follow the rollout plan in the
   spec to flip `CSRF_MODE` from `"report-only"` to enforcing, after
   monitoring confirms the dashboard is reliably bootstrapping the
   cookie on anonymous traffic.
3. **0020 / 0023 production cutover** — both flows are code-complete in
   `main`; production deployment depends on environment-specific
   credentials (Stripe live keys, Google OAuth client) that are
   intentionally outside this audit.

## Ambiguous decisions worth flagging

- **0016 status choice**: the spec's pre-audit header was `in progress`
  and the task README explicitly distinguished "code-complete" from
  "verification-complete". The audit treats this as `shipped-with-gaps`
  rather than `shipped` because the spec's authors chose to gate the
  status on manual QA + DB-backed integration verification. A different
  reviewer who considers manual QA optional polish could legitimately
  reclassify this to `shipped`.
- **0021 status choice**: similarly, the spec's authors chose a
  deliberate report-only landing as the first PR. Treating the
  report-only-then-enforce sequence as one feature is what tips this
  into `shipped-with-gaps`. If the team views report-only as the
  feature's intended steady state until ops signs off, this could be
  reclassified `shipped`.

## Files updated by this audit

22 spec files in `docs/specs/` and 20 task READMEs in `docs/tasks/`
were edited. The two task READMEs that were already accurate
(`docs/tasks/0001-core-foundation/README.md` — "completed / historical"
and `docs/tasks/0002-dashboard-shell-and-workspace-navigation/README.md`
— "Status: shipped") were left untouched. This summary file
(`docs/tasks/status-audit.md`) was created new.

No code, schema, migrations, generated files, or tests were modified.
