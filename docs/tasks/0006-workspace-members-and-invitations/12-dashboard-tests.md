# 12. Dashboard tests (minimal and critical)

## Goal

Cover the dashboard surface introduced by 0006 with a **minimal, critical
test set** per [operating-manual.md §13](../../dev/operating-manual.md)
and the dashboard testing rules in
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md): Vitest
`*.test.ts` for pure logic, hooks, decision helpers, and error mapping
co-located beside the helper. Destructive-action safety, security-adjacent
UI gating, and the partial-failure recovery flow are verified manually via
the preview workflow against the spec acceptance criteria.

Do **not** add `*.test.tsx`, React Testing Library, jsdom, route
integration tests, or MSW. The dashboard testing convention forbids them.

## Context

[0006-workspace-members-and-invitations.md §Test Plan](../../specs/0006-workspace-members-and-invitations.md)
enumerates the minimal set. The critical scope intentionally excludes
list filters, drawer chrome rendering, activity-tab rendering, mobile
breakpoints, and the broad accessibility audit — those are verified
manually.

## Dependencies

- Tasks 04–10 in 0006.

## Scope

### Vitest unit (logic only) — `*.test.ts`

Co-locate beside each helper (per `apps/dashboard/CLAUDE.md`). No
`__tests__/` directory.

- **Mutation error mappers**:
  - `use-update-workspace-member-role`: `role_invalid_scope`,
    `role_deleted` → field-error key; `last_owner_protected`,
    `owner_target_protected` → destructive toast keys whose copy
    quotes the canonical sentence
    "A workspace must always have at least one active Owner."
    verbatim; `permission_denied` → destructive toast key; unknown
    → generic destructive toast.
  - `use-remove-workspace-member`: same canonical-sentence treatment
    for `last_owner_protected`; `owner_target_protected`,
    `self_target` (defense in depth), `permission_denied`, unknown.
  - `use-invite-workspace-member`: `email_invalid`,
    `email_already_member` → field-error keys;
    `email_has_pending_invitation` → resend success toast key (NOT
    an error); `role_invalid_scope`, `role_deleted` → form-error
    keys; `permission_denied` → destructive toast; unknown →
    generic destructive toast.
- **Event role-change plan**: given a saved per-event row and a chosen
  new role id, returns
  `[revoke(currentMembershipId), grant({ workspaceMembershipId, eventId, roleId: newRoleId })]`.
- **Partial-failure recovery plan**: given a partial-failure state
  (revoke succeeded, grant failed), returns
  `[grant({ workspaceMembershipId, eventId, roleId: newRoleId })]`.
- **Member-route discriminator** (`parse-member-route.ts`): TanStack
  Router match params resolve to `{ kind: 'active', workspaceMembershipId }`,
  `{ kind: 'invitation', invitationId }`, or `{ kind: 'not-found' }`.

### Manual preview-workflow checklist (no automated component tests)

Verified in the preview workflow. Document the run in the implementation
handoff (screenshots and/or short notes per item).

- **Destructive safety — Remove member confirm flow**:
  - Opens the destructive confirm dialog with the spec's title / body
    / confirm copy resolved through the documented i18n keys
    (`members.detail.remove.confirmDialog.title` / `.body` /
    `.confirm`).
  - Confirm fires `removeWorkspaceMember(memberId)` (verify in the
    network panel).
  - Cancel fires nothing.
  - Escape behaves as Cancel.
- **Security gating — last-Owner Remove disabled**: an Owner target
  who is the only active Owner renders the Remove control disabled
  with helper copy paraphrased from the canonical sentence. The
  control fires no mutation when activated.
- **Security gating — self-target Remove and self-target role select
  disabled**: the caller's own row disables the Remove control and
  the role select. Neither control fires a mutation when activated.
- **Security gating — Owner-target role-select gating**: a non-Owner
  caller on an Owner-system-role target cannot see the Owner option
  in the role select dropdown.
- **Security gating — no raw invite link in production**: after a
  successful invite, the invite-success toast and the
  pending-invitation drawer's invitation-summary card never render
  any DOM string that matches a raw invitation token / link pattern
  (search the rendered text in dev tools). Defense-in-depth against a
  future regression where the dev-only `inviteLink` field is added
  to the GraphQL selection.
- **Partial-failure recovery — event role change**: induce
  `revokeEventMembership` success followed by `grantEventMembership`
  failure (e.g. dev-tooling network override or a temporary backend
  toggle). Verify the inline alert appears on the affected row with
  the canonical copy from
  `members.errors.eventRoleChangePartialFailure`, plus a Retry button.
  Clicking Retry re-issues only the grant. A second failing retry
  leaves the alert visible and the Retry button available.

## Non-scope

- React Testing Library, jsdom, MSW, route integration tests, or any
  `*.test.tsx` file in the dashboard. The dashboard testing convention
  forbids them.
- A `__tests__/` directory under any dashboard module. Tests are
  co-located beside the helper.
- List filters, sort comparator, drawer chrome rendering, activity tab
  rendering, mobile breakpoints, broad accessibility audit. All
  verified manually per spec.
- New backend tests. Coverage lives in Task 11 and 0001.
- End-to-end browser tests.
- Visual regression / screenshot diff tests.
- Hook integration tests.

## Implementation Notes

- Extract every helper out of components and hooks into standalone
  `lib/*.ts` files; tests target the helpers directly and live next
  to the helper as `*.test.ts`.
- Mutation hooks use the existing dashboard error-mapping primitives
  (`@/lib/form-errors`) with per-field overrides; tests assert against
  the localized key catalog (`members.*` / `errors.*`), not hardcoded
  English copy.
- For the no-raw-invite-link manual check, use a regex such as
  `/inv_[A-Za-z0-9_-]{32,}|runsheet\.app\/[^\/]+\/invite\//` against
  the rendered DOM text in dev tools.
- For the partial-failure manual check, the Retry behavior is best
  confirmed by inspecting the network panel: exactly one
  `revokeEventMembership` followed by repeated `grantEventMembership`
  attempts.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/members/lib/role-change-error-map.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/members/lib/remove-member-error-map.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-error-map.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/members/lib/event-role-change-plan.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/members/lib/parse-member-route.ts` (helper) + `.test.ts`

## Acceptance Criteria

- All Vitest scenarios listed under [Scope](#scope) have at least one
  passing assertion, co-located beside the helper as `*.test.ts`.
- `pnpm --filter @runsheet/dashboard test` passes with the new tests.
- `pnpm --filter @runsheet/dashboard typecheck` passes.
- The dashboard contains **no** `*.test.tsx` files, no React Testing
  Library imports, no jsdom configuration, no MSW, and no
  route-integration tests added by this task.
- Tests are co-located beside the helper they cover (no `__tests__/`
  directory).
- The canonical sentence ("A workspace must always have at least one
  active Owner.") is referenced by key in the error-mapper tests; the
  preview-workflow checklist confirms the rendered helper copy on the
  last-Owner-Remove-disabled control paraphrases that sentence.
- Error mapper assertions use the localized key catalog rather than
  hardcoded English strings.
- The manual preview-workflow checklist in [Scope](#scope) is executed
  and the run is documented in the implementation handoff (destructive
  safety, security gating, no-raw-invite-link, partial-failure
  recovery).

## Test Expectations

- Backend: none (per scope; backend coverage is in Task 11 and 0001).
- Dashboard: every Vitest scenario above lands as a passing test
  co-located beside its helper.

## Permission / Security Notes

- The preview-workflow checks treat backend authorization as
  authoritative: permission-denied paths are exercised by running the
  preview against a viewer without the required permission, and the
  destructive toast must not leak member identifiers.
- Workspace isolation is enforced server-side regardless of any
  dashboard test setup.
- Permission checks fail closed: every scenario covers both authorized
  and unauthorized variants where applicable.
- The no-raw-invite-link preview check is the production-UI safeguard:
  even if a future code change accidentally selects the dev-only
  `inviteLink` field, the rendered DOM must not contain a raw
  token-like string.

## Activity Logging Notes

- Tests assert mutations are called via mocked hook spies. They do
  not assert on the activity log directly.
- Backend coverage of activity rows (including the resend write order)
  lives in Task 11 and 0001.

## Handoff Notes

- When implementation lands, verify the members surface end-to-end via
  the preview workflow against the spec acceptance criteria for
  Owner, Admin, and Viewer permission sets.
- New error codes or new pure logic land an accompanying Vitest test
  co-located beside the helper. New destructive controls, new
  permission gates, or new partial-failure flows land an entry in the
  manual preview-workflow checklist — not a new `*.test.tsx`.
