# Attendee approval + allocation review UX — design

Date: 2026-07-08
Status: approved (pending written-spec review)

## Problem

The pending-attendee review surface (attendee detail → Overview) works functionally but
reads as technical rather than operational. An event organiser opening a pending attendee
should be able to: glance at requested allocations per show date, approve everything in one
click when it looks fine, or click a specific cell to make a partial decision. Today the
header says "Approve all" with detached helper text, the pending banner is passive, review
cells under-signal that they are clickable, and the allocation popover is large/modal-like
with the decline action stranded far from approve.

Separately, the quantity-reconciliation logic (partial grant, reuse-declined-before-create,
issued-count clamp) lives **client-side** as a pure planner and is applied as **two
sequential mutations** per action (non-atomic). The lifecycle itself is already specified in
`docs/domains/items.md:143-180` and already correct + unit-tested
(`apps/dashboard/src/modules/attendees/lib/item-assignment/approved-quantity.ts` +
`approved-quantity.test.ts`). We are moving it server-side to make it atomic and
server-authoritative (credential-safe row reuse regardless of client behaviour).

## Goals

- Calm, operationally efficient attendee decision UI: compact header decision, action-oriented
  pending banner, clearly-reviewable cells, a tight popover with approve/decline grouped as
  one decision.
- Move quantity reconciliation to two atomic, cell-keyed backend mutations; delete the
  client-side multi-mutation orchestration.
- Preserve the multi-date matrix (no new columns), keep issuing absent from attendee detail
  (issued counts read-only), leave check-in untouched.

## Non-goals

- No changes to issuing (spec 0035) or check-in.
- No order-level allocation caps (the deferred "allocation" order-cap model, orders.md).
- No new matrix columns (requested/approved/pending/issued stay derived, not columnar).
- No change to the assigned-item status enum or the transition table.

## Vocabulary (per #9)

- **allocation** — a unit row across a date, in user-facing copy only.
- **item** — an item type.
- Backend identifiers use **assignedItem** + cell naming, never "allocation" (that term is
  reserved for the future order-cap model). Decision (D).

## Confirmed decisions

- **(A)** Two atomic mutations keyed by a cell coordinate `(attendeeId, itemId, eventDateId|null)`;
  the server loads and selects rows in-transaction. Not one unified mutation, not client id-lists.
- **(B)** Approved-quantity **decrease = revoke** (`approved → revoked`), not decline. Matches
  the transition table + items.md and keeps the row reusable (revoked → approved) for a later
  re-increase, preserving a future per-unit credential.
- **(C)** Increase reuse order: oldest **declined → then oldest revoked → then create new** for
  any shortfall (per #8). This ordering is centralized in the reconcile helper and explicitly
  documented, so it can become credential-aware later (credentialed reusable → uncredentialed
  reusable → create new) by changing only the helper — no UI or mutation-contract change.
- **(D)** Backend naming uses "assignedItem"/cell; "allocations" stays in UI copy.
- **(E)** Header scope line shows **nothing** when there are no pending allocations.
- **(F)** Banner "Review individually" scrolls the matrix into view and focuses the first
  pending cell.
- **(G)** Popover drops the "requested" breakdown line (always 0 for live data).

## Current state (verified)

- `assigned_items`: one row per unit; status enum `pending | approved | declined | revoked`
  (`packages/database/src/enums/attendees.ts`); issuance is the `issuedAt` timestamp, not a
  status. No credential column yet (reserved, future).
- Transition table (`helpers/assigned-item-transitions.ts`): `pending → approved|declined`,
  `approved → revoked`, `revoked → pending|approved`, `declined → approved`.
- Backend has only primitive batch mutations (`approveAssignedItems`, `declineAssignedItems`,
  `revokeAssignedItems`, `restoreAssignedItems`, `assignItem`) + `applyAssignedItemsStatus`
  (transitions supplied ids, validates, rejects revoking an issued row, writes activity) and
  `applyAttendeeDecision` (combined attendee approve/decline of pending items). No server-side
  quantity reconciliation.
- Client planner (`approved-quantity.ts`) computes reuse/clamp; orchestrated by
  `use-attendee-detail-item-actions.ts` (`reviewPendingRecords`, `setApprovedQuantity`) as two
  sequential mutations.
- Permissions (`modules/attendees/lib/permissions.ts`): `attendee.approve` → `canApprove`,
  `attendee.decline` → `canDecline`, `item.approve` → `canApproveItems`, `item.assign` →
  `canAssignItems`.

## Backend design

Two new mutations, both gated by `item.approve`, both returning `AttendeeDetail`, both writing
activity rows per transition, both in a single transaction, both tenancy-guarded.

### Shared helper — `apps/api/src/modules/attendees/helpers/assigned-item-reconcile.ts`

Ported (not reinvented) from the client planner. Pure selection functions + a transactional
executor:

- Cell load + tenancy guard `requireAttendeeItemCell(ctx, { attendeeId, itemId, eventDateId })`:
  validates the attendee belongs to the caller's workspace/event and the item exists, returns
  the cell's non-deleted rows (all statuses). Built from the existing `references.ts` guards;
  `eventDateId = null` selects the EVENT column (`eventDateId IS NULL`).
- `reviewAssignedItemCell(ctx, input)` — resolves the cell's **pending** rows only:
  `n = clamp(approveQuantity, 0, pendingCount)`; approve the first `n` pending (creation order,
  `pending → approved`), decline the rest (`pending → declined`). Never touches approved/issued/
  declined/revoked. No-op if no pending rows.
- `setAssignedItemCellApprovedQuantity(ctx, input)` — reconciles the **approved** count:
  - `current = approvedRows.length` (incl. issued); `issuedCount = approvedRows with issuedAt`.
  - `target = max(issuedCount, max(0, trunc(quantity)))` — never below issued.
  - `target == current` → no-op.
  - Increase: `delta = target - current`; reuse oldest declined then oldest revoked
    (`→ approved`) up to `delta`; create `delta - reused` new approved rows via `createMany`.
  - Decrease: revoke the oldest `current - target` **unissued** approved rows (`approved → revoked`).
  - Never touches pending rows; issued rows never change.

Reuse ordering (declined → revoked → new) is defined once, here, and documented in-place — never
duplicated into resolvers, mutations, or tests. When per-unit credentials exist, the reuse step
becomes credential-aware (credentialed reusable rows first) by editing only this helper; the UI,
the mutation contracts, and the tests' observable outcomes stay the same.

### GraphQL

- `reviewAssignedItemCell(input: ReviewAssignedItemCellInput!): AttendeeDetail`
  where `ReviewAssignedItemCellInput { attendeeId: ID!, itemId: ID!, eventDateId: ID, approveQuantity: Int! }`.
- `setAssignedItemCellApprovedQuantity(input: SetAssignedItemCellApprovedQuantityInput!): AttendeeDetail`
  where `SetAssignedItemCellApprovedQuantityInput { attendeeId: ID!, itemId: ID!, eventDateId: ID, quantity: Int! }`.
- Resolvers under `apps/api/src/modules/attendees/mutations/`, registered in `resolvers.ts`.
- Zod validation in `packages/validation` (quantity bounds mirror `assignItem`: 0–250).

### API integration tests (moved server-side, per #8)

1. 5 pending, review approve 3 ⇒ 3 approved, 2 declined.
2. then set quantity 4 ⇒ one declined row reactivated (**assert same row id** — credential
   preservation), 4 approved / 1 declined.
3. then set quantity 5 ⇒ second declined row reactivated, 5 approved.
4. increase beyond reusable ⇒ only the missing count is created new.
5. issued = 2, set quantity 0 ⇒ clamps to 2, revokes only unissued; issued rows never revoked.
6. decrease revokes oldest unissued approved (creation order).
7. fail-closed without `item.approve`.
8. cross-workspace attendee/item rejected by the tenancy guard.

## Frontend design

### 1. Header decision (`attendee-detail-header.tsx`)

- Primary button always **"Approve"** (remove the "Approve all" label variant).
- Scope line under the buttons:
  - `canApproveItems && pending > 0` → "Also approves {n} pending allocations".
  - `!canApproveItems && pending > 0` → "Only approves attendee · {n} allocations remain pending".
  - `pending == 0` → none (E).
- Decline → confirmation dialog; body states whether pending allocations are also declined
  (existing `declineConfirmBody` / `declineConfirmBodyAttendeeOnly`, reworded to "allocations").

### 2. Pending banner (`attendee-assigned-items-section.tsx`)

- Title: "{n} allocations need review".
- Description: "Approve them with the attendee, or review individual cells below."
- Primary "Approve pending" — only when the attendee is already approved (while the attendee is
  pending, the header owns the combined approve; banner must not compete).
- Ghost "Review individually" → scroll matrix into view + focus first pending cell (F).

### 3. Matrix cell (`item-assignment-cells.tsx`, `item-assignment-table.tsx`)

- Add subtle full-cell hover/focus background (today only a focus ring on the trigger); keep the
  colored underline.
- aria/title: "{n} pending approval · click to review" for reviewable cells; not colour-alone.
- Behaviour unchanged (already a focusable popover trigger / mobile sheet button).

### 4. Popover (`allocation-cell-popover.tsx`)

Compact quick-editor, not a modal:

- Small ghost close icon top-right (replace the oversized square control); tighten vertical spacing.
- Header: glyph + item name + "Show 1 · Sat" (date / show-day context).
- Compact status summary: "2 pending review" then "0 approved · 0 issued" (drop "requested", G).
- Review control (pending mode): "Approve quantity" `[- N +]`, default N = pending count.
- Decision row **directly below the control**: `[Approve 2] [Decline all]` — full grant; partial →
  `[Approve 1 · decline 1] [Decline all]` + hint "Remaining 1 will be declined." Approve is a
  normal-size green button (established `bg-status-green`); Decline sits beside it.
- Approved mode (no pending): "Approved quantity" `[- N +]`, min = issued count.
- Metadata below the actions: "Source · Manual", "Last updated by X · date".
- Amber review block lightened (thin accent, not a heavy card).
- Wiring: review control → `reviewAssignedItemCell(cell, approveQuantity)`; approved stepper →
  `setAssignedItemCellApprovedQuantity(cell, quantity)`. Typed numeric input + clamp retained for
  input UX; the server is authoritative.

### Client rewire

- `use-attendee-detail-item-actions.ts`: `reviewPendingRecords` / `setApprovedQuantity` become
  thin calls to the two new mutations, passing cell coordinate + number (no id lists).
- New gql.tada documents; `use-assigned-item-mutations.ts` gains two wrappers. Existing id-list
  mutations stay (group approve/decline/revoke still use them). Regenerate persisted ops
  (`pnpm codegen`).
- Delete `planApprovedQuantityChange` / `planPendingReviewSplit` + `approved-quantity.test.ts`
  (logic now lives + is tested server-side). Partial-grant label math (`declineCount =
  pending - approveCount`) stays inline in the popover for display only. Per-row counts continue
  to be derived client-side from the fragment for display (stepper min/max, labels).

## Copy (i18n — `packages/i18n/src/locales/en/attendees.ts`)

New/changed keys (allocations vs items per #9): header `approve` (drop `approveAll` usage),
`approveScopeAlsoApproves`/Plural, keep/rewordd `approveScopeAttendeeOnly`/Plural; banner
`pendingReviewTitle`/Plural, `pendingReviewDescription`, `approvePending`, `reviewIndividually`;
cell `cellPendingReviewAria`/Plural (+ "· click to review"); popover status summary + partial-grant
labels reused (`approvePending`, `approveSplit`, `reviewRemainderHint`). Remove now-unused keys.

## Stories (dashboard Storybook — the sanctioned component-test surface)

Add/update: pending header ("Approve" + "Also approves 2 pending allocations"); permission-limited
attendee-only ("Only approves attendee · 2 allocations remain pending" — currently untested);
banner (title + description + Approve pending / Review individually); popover partial grant
("Approve 1 · decline 1" + hint); reactivated-declined-rows state; issued read-only (clamp, no
issue actions); cell hover/focus affordance.

## Preserved invariants

No issue actions on attendee detail (issued shown read-only); check-in untouched; no new matrix
columns; multi-date matrix kept; status enum + transition table unchanged.

## Validation

`pnpm --filter @runsheet/dashboard typecheck` (run `tsc` directly per Node-24 `check:gql` crash),
`pnpm lint`, `pnpm --filter @runsheet/dashboard storybook:test`,
`pnpm --filter @runsheet/dashboard test`, `pnpm --filter @runsheet/api typecheck`,
`pnpm --filter @runsheet/api test:integration`, `pnpm codegen:check`.

## Open questions

None blocking. The declined-before-revoked reuse order (C) is a deliberate MVP choice, centralized
in the reconcile helper. When per-unit credentials exist, switch the reuse step to
credentialed-reusable → uncredentialed-reusable → create-new — a helper-only change, no UI or
mutation-contract impact.
