# 08. Dashboard upgrade prompts + over-limit banner wiring

## Goal

Build the inline upgrade-prompt component that renders when a
mutation throws `PLAN_LIMIT_EXCEEDED`, wire it into every mutation
that can throw the error, wire the soft-block toast for attendee
import, and integrate the over-limit banner on the billing settings
page (using the `over_limit` flag from 0020).

## Dependencies

- Task 02 (entitlements helpers — the error responses).
- Task 06 (downgrade overrun query — used by task 09).
- 0020 task 15 (billing settings page — extended here).

## Scope

### `<PlanLimitUpgradePrompt>` component

New shared component at
`apps/dashboard/src/modules/workspaces/billing/components/plan-limit-upgrade-prompt.tsx`:

Props:

- `error`: the GraphQL error response (with extensions per task 02).
- `workspaceSlug`: for the upgrade CTA link.
- `onDismiss`: optional close handler.

Renders:

- Compact card with:
  - Title: localized per resource (e.g. "You've reached your
    plan's limit on workspace users").
  - Body: localized per resource (e.g. "Upgrade to add more.").
  - "Upgrade plan" button → navigates to
    `/$workspaceSlug/settings/billing`.
  - Optional Dismiss button.

The component is a presentational primitive; consumers (mutation
hooks, form components) instantiate and pass the error.

### Per-mutation wiring

For each mutation that can throw `PLAN_LIMIT_EXCEEDED`:

- Wrap the mutation hook with an error handler that maps the
  error code + extensions into the upgrade-prompt props.
- The host form / page renders the prompt inline (the form is
  not cleared; user can adjust inputs or close the prompt).

Affected hooks (existing today):

- `useInviteWorkspaceMember` (members module)
- `useAcceptWorkspaceInvitation` (invite module)

For event-mode mutations as they exist:

- `useCreateEvent`, `useRestoreEvent`, etc.

### Soft-block toast for attendee import

For `useImportAttendees` (when event-mode imports exist):

- On success with a `warning` payload, render a non-fatal toast:
  "X attendees imported. You're over your plan's limit; upgrade
  before publishing this event."
- The toast includes an "Upgrade" CTA linking to the billing
  settings page.
- The event detail page (when present) surfaces a persistent
  over-limit banner for that event (separate from the toast).

### Over-limit banner on billing settings page

In `apps/dashboard/src/modules/workspaces/billing/components/billing-settings-page.tsx`
(from 0020 task 15):

- When `workspace_billing.over_limit = true`, render a red
  AlertMessage banner at the top of the page: "Your workspace is
  over your plan's limits. Upgrade or reduce usage to continue."
- The usage panel rows for over-limit resources gain red badges
  and "X above limit" text.
- The Upgrade CTA becomes more prominent (e.g. larger button or
  banner-CTA).

### Error-mapping helper

New `apps/dashboard/src/modules/workspaces/billing/lib/plan-limit-error-map.ts`:

```ts
export function parsePlanLimitError(error: GraphQLError): {
  resource: string;
  current: number;
  limit: number;
  violations?: Array<{ resource: string; current: number; limit: number }>;
} | null {
  if (error.extensions?.code !== "PLAN_LIMIT_EXCEEDED") return null;
  return {
    resource: error.extensions.resource as string,
    current: error.extensions.current as number,
    limit: error.extensions.limit as number,
    violations: error.extensions.violations as ... | undefined,
  };
}
```

Unit-test in task 10.

## Non-scope

- Downgrade confirmation dialog (task 09).
- Backend changes (those live in tasks 02–06).
- i18n keys + tests (task 10).
- Building any in-app notification UI (the user explicitly chose
  email-preferences-only for 0019; no in-app inbox in this pass).

## Implementation Notes

- The upgrade-prompt component is presentational; do not bake in
  the error parsing — pass parsed props from the consumer.
- The "Upgrade" CTA navigates to the billing settings page rather
  than directly to Stripe Checkout because the user may want to
  review their current plan before deciding.
- The soft-block toast for attendee import is a one-time per-
  operation surface; the persistent banner on the event detail
  page is the long-lived signal.
- The over-limit banner uses the existing AlertMessage UI
  primitive.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/billing/components/plan-limit-upgrade-prompt.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/plan-limit-error-map.ts` (new)
- `apps/dashboard/src/modules/workspaces/members/api/use-invite-workspace-member.ts` (extend)
- `apps/dashboard/src/modules/workspaces/invitations/api/use-accept-workspace-invitation.ts` (extend)
- `apps/dashboard/src/modules/workspaces/billing/components/billing-settings-page.tsx` (extend with over-limit banner)
- `apps/dashboard/src/modules/workspaces/billing/components/usage-panel.tsx` (extend with red badges for over-limit rows)

## Acceptance Criteria

- `<PlanLimitUpgradePrompt>` renders correctly with the documented
  resource labels and CTAs.
- `useInviteWorkspaceMember` surfaces the prompt on
  `PLAN_LIMIT_EXCEEDED`.
- `useAcceptWorkspaceInvitation` does likewise.
- Soft-block toast renders on attendee import overrun (if mutation
  exists today).
- Over-limit banner renders on the billing settings page when
  `over_limit=true`.
- Usage panel rows for over-limit resources have visible warning
  styling.

## Test Expectations

- Pure-helper tests in task 10:
  - `parsePlanLimitError` correctly maps GraphQL error to prompt
    props.
  - Over-limit banner predicate from billing fragment.

## Permission / Security Notes

- Frontend prompts are convenience UI; backend remains
  authoritative (every mutation re-checks).

## Activity Logging Notes

- N/A (frontend only).

## Handoff Notes

- Task 09 adds the downgrade confirmation dialog.
- Task 10 adds i18n keys + dashboard tests + manual QA.
