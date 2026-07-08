# Attendee Approval + Allocation Review (Frontend) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Depends on:** `2026-07-08-attendee-allocation-reconcile-backend.md` (the two mutations `reviewAssignedItemCell` and `setAssignedItemCellApprovedQuantity` must exist in the schema first).

**Goal:** Redesign the attendee approval + allocation review UI (header decision, pending banner, matrix-cell affordance, allocation popover) to read as a calm operational surface, and rewire the review/quantity actions onto the two atomic backend mutations, deleting the client-side reconcile planner.

**Architecture:** The dashboard keeps deriving per-row counts from the `AssignedItem` fragment for display, but no longer computes mutation id-lists. `reviewPendingRecords`/`setApprovedQuantity` become thin calls that pass the cell coordinate `(attendeeId, itemId, eventDateId)` + a number to the new mutations. UI work is scoped to four existing component files + copy + stories.

**Tech Stack:** React, TanStack Router, gql.tada, `@runsheet/i18n` (compile-time typed catalog), `@runsheet/ui` (shadcn + v2.5 tokens), Storybook (`@storybook/addon-vitest`).

## Global Constraints

- Copy: use "allocations" for unit rows, "items" for item types. Examples: "8 allocations need review", "Also approves 8 pending allocations", "Approve 1 · decline 1".
- Tokens: shadcn-named defaults; reach for v2.5-only (`text-text-1..4`, `bg-status-*`, `bg-brand-soft`) only where there's no shadcn counterpart. Approve = established `bg-status-green`; pending = `bg-status-yellow`.
- No issue actions on attendee detail (issued counts read-only). Check-in untouched. No new matrix columns. Multi-date matrix kept.
- Dashboard tests are Vitest `*.test.ts` for pure helpers only; component states live in Storybook stories. No `*.test.tsx`, jsdom, or RTL.
- Approved quantity input min = issued count; typed numeric input retained; clamp is UI-only (server is authoritative).
- Never hand-edit generated files; run `pnpm codegen` after gql changes.

## File Structure

- Modify `packages/i18n/src/locales/en/attendees.ts` — copy.
- Create `apps/dashboard/src/graphql/mutations/assigned-item-cell.ts` — 2 gql.tada documents.
- Modify `apps/dashboard/src/modules/attendees/api/use-assigned-item-mutations.ts` — 2 wrappers.
- Modify `apps/dashboard/src/modules/attendees/api/use-attendee-detail-item-actions.ts` — rewire `reviewPendingRecords` + `setApprovedQuantity`.
- Delete `apps/dashboard/src/modules/attendees/lib/item-assignment/approved-quantity.ts` + `approved-quantity.test.ts`.
- Modify `attendee-detail-header.tsx` (header decision + scope line).
- Modify `attendee-assigned-items-section.tsx` (banner) + `item-assignment-table.tsx` / `item-assignment-cells.tsx` (cell affordance) + `allocation-cell-popover.tsx` (popover).
- Modify the two `*.stories.tsx` + `attendee-detail-page-sample-data.ts` as needed.

---

### Task F1: Copy (i18n)

**Files:**
- Modify: `packages/i18n/src/locales/en/attendees.ts`

**Interfaces:**
- Produces new keys consumed by F4-F8. The catalog is compile-time typed (`TranslationKey = Paths<EnDictionary>`), so adding keys re-types `t(...)` immediately; removing a still-referenced key is a type error.

- [ ] **Step 1: Add/adjust keys**

In the `actionBar` namespace (near line 168): keep `approve: "Approve"`, stop using `approveAll` (leave or delete once F4 removes its only reference). Add:

```ts
    approveScopeAlsoApproves: "Also approves {count} pending allocation",
    approveScopeAlsoApprovesPlural: "Also approves {count} pending allocations",
```

Keep the existing `approveScopeAttendeeOnly` / `...Plural` (reword to "allocations remain pending" if not already). In the `items` namespace (near line 249) replace the banner keys and add cell/aria copy:

```ts
    pendingReviewTitle: "{count} allocation needs review",
    pendingReviewTitlePlural: "{count} allocations need review",
    pendingReviewDescription:
      "Approve them with the attendee, or review individual cells below.",
    approvePending: "Approve pending",
    reviewIndividually: "Review individually",
    cellPendingReviewAria: "{count} pending approval",
    cellPendingReviewAriaPlural: "{count} pending approval",
    cellPendingReviewHint: "click to review",
```

Retain the popover keys already present (`approvePending: "Approve {count} pending"` is a different key path under review control — verify no collision; if the banner and popover both want `approvePending`, name the banner one `approvePendingBanner`). Remove `pendingReviewCount`/`Plural` and `approveAllPending` once F5 stops referencing them.

- [ ] **Step 2: Typecheck the catalog consumers later** — F4/F5 will fail to typecheck if a key name is wrong; that is the validation. Commit with F5 (copy has no standalone test).

- [ ] **Step 3: Commit**

```bash
git add packages/i18n/src/locales/en/attendees.ts
git commit -m "i18n(attendees): action-oriented review copy (allocations vocabulary)"
```

---

### Task F2: gql documents + mutation hooks

**Files:**
- Create: `apps/dashboard/src/graphql/mutations/assigned-item-cell.ts`
- Modify: `apps/dashboard/src/modules/attendees/api/use-assigned-item-mutations.ts`

**Interfaces:**
- Consumes: backend mutations `reviewAssignedItemCell`, `setAssignedItemCellApprovedQuantity` (return `...AttendeeDetail`).
- Produces hook methods:
  - `reviewAssignedItemCell(input: { attendeeId; itemId; eventDateId: string | null; approveQuantity: number }): Promise<...>`
  - `setAssignedItemCellApprovedQuantity(input: { attendeeId; itemId; eventDateId: string | null; quantity: number }): Promise<...>`

- [ ] **Step 1: Write the documents**

Mirror `apps/dashboard/src/graphql/mutations/assigned-item-status.ts` (same `graphql.persisted(...)` + `...AttendeeDetail` selection). Create `apps/dashboard/src/graphql/mutations/assigned-item-cell.ts`:

```ts
import { graphql } from "@/graphql/tada";
import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";

export const ReviewAssignedItemCellMutation = graphql.persisted(
  "<hash>",
  graphql(
    `mutation ReviewAssignedItemCell($input: ReviewAssignedItemCellInput!) {
      reviewAssignedItemCell(input: $input) { ...AttendeeDetail }
    }`,
    [AttendeeDetailFragment],
  ),
);

export const SetAssignedItemCellApprovedQuantityMutation = graphql.persisted(
  "<hash>",
  graphql(
    `mutation SetAssignedItemCellApprovedQuantity($input: SetAssignedItemCellApprovedQuantityInput!) {
      setAssignedItemCellApprovedQuantity(input: $input) { ...AttendeeDetail }
    }`,
    [AttendeeDetailFragment],
  ),
);
```

Match the exact import paths + fragment name used by the sibling `assigned-item-status.ts` (read it first). The `persisted` hash is filled by codegen — follow the repo's persisted-op workflow (the sibling shows the exact call form).

- [ ] **Step 2: Add hook wrappers**

In `use-assigned-item-mutations.ts`, add two methods mirroring the existing `approveAssignedItems` wrapper (same `useMutation`/execute + error unwrap):

```ts
const reviewAssignedItemCell = useCallback(
  (input: {
    attendeeId: string;
    itemId: string;
    eventDateId: string | null;
    approveQuantity: number;
  }) => run(ReviewAssignedItemCellMutation, { input }),
  [run],
);
const setAssignedItemCellApprovedQuantity = useCallback(
  (input: {
    attendeeId: string;
    itemId: string;
    eventDateId: string | null;
    quantity: number;
  }) => run(SetAssignedItemCellApprovedQuantityMutation, { input }),
  [run],
);
```

Return both from the hook. (`run` = whatever execute-and-unwrap the file already uses for the other mutations — reuse it verbatim.)

- [ ] **Step 3: Codegen + typecheck**

Run: `pnpm --filter @runsheet/dashboard codegen && pnpm --filter @runsheet/dashboard exec tsc --noEmit -p tsconfig.json`
Expected: PASS; persisted-operations JSON updated.

- [ ] **Step 4: Commit**

```bash
git add apps/dashboard/src/graphql/mutations/assigned-item-cell.ts apps/dashboard/src/modules/attendees/api/use-assigned-item-mutations.ts apps/api/src/core/graphql/persisted-operations.generated.json
git commit -m "feat(dashboard): gql + hooks for cell reconcile mutations"
```

---

### Task F3: Rewire actions, delete client planner

**Files:**
- Modify: `apps/dashboard/src/modules/attendees/api/use-attendee-detail-item-actions.ts`
- Delete: `apps/dashboard/src/modules/attendees/lib/item-assignment/approved-quantity.ts`, `apps/dashboard/src/modules/attendees/lib/item-assignment/approved-quantity.test.ts`
- Modify: `apps/dashboard/src/modules/attendees/components/item-assignment/allocation-cell-popover.tsx` (call sites — full redesign in F7; here only the call contract changes)

**Interfaces:**
- `reviewPendingRecords(busyKey, { attendeeId, itemId, eventDateId, approveQuantity })` → calls `mutations.reviewAssignedItemCell`.
- `setApprovedQuantity(busyKey, { attendeeId, itemId, eventDateId, quantity })` → calls `mutations.setAssignedItemCellApprovedQuantity`.
  (Both now take the cell coordinate + a number; no id lists.)

- [ ] **Step 1: Rewrite `reviewPendingRecords`**

Replace the current two-mutation body (`use-attendee-detail-item-actions.ts:279-307`) with a single call:

```ts
const reviewPendingRecords = useCallback(
  (
    busyKey: string,
    cell: {
      attendeeId: string;
      itemId: string;
      eventDateId: string | null;
      approveQuantity: number;
      declineCount: number;
    },
  ): Promise<boolean> => {
    const successKey: SuccessKey =
      cell.declineCount === 0
        ? "approveSuccess"
        : cell.approveQuantity === 0
          ? "declineSuccess"
          : "reviewSuccess";
    return run(
      busyKey,
      () =>
        mutations.reviewAssignedItemCell({
          attendeeId: cell.attendeeId,
          itemId: cell.itemId,
          eventDateId: cell.eventDateId,
          approveQuantity: cell.approveQuantity,
        }),
      successKey,
    );
  },
  [mutations, run],
);
```

- [ ] **Step 2: Rewrite `setApprovedQuantity`**

Replace `use-attendee-detail-item-actions.ts:319-366` with:

```ts
const setApprovedQuantity = useCallback(
  (
    busyKey: string,
    cell: {
      attendeeId: string;
      itemId: string;
      eventDateId: string | null;
      quantity: number;
    },
  ): Promise<boolean> =>
    run(
      busyKey,
      () =>
        mutations.setAssignedItemCellApprovedQuantity({
          attendeeId: cell.attendeeId,
          itemId: cell.itemId,
          eventDateId: cell.eventDateId,
          quantity: cell.quantity,
        }),
      "updateSuccess",
    ),
  [mutations, run],
);
```

Remove the now-unused `planApprovedQuantityChange` / `planPendingReviewSplit` imports and the `attendeeId` closure if it was only used to build `assignItem` (the mutation now receives `attendeeId` in the cell arg — keep whichever the surrounding code needs).

- [ ] **Step 3: Update the view-model types**

In `attendee-detail-view-model.ts`, change `onReviewPendingRecords` / `onSetApprovedQuantity` signatures (lines ~229-249) to the new cell-coordinate shapes above, and update the route-page wiring that constructs them.

- [ ] **Step 4: Delete the client planner + test**

```bash
git rm apps/dashboard/src/modules/attendees/lib/item-assignment/approved-quantity.ts apps/dashboard/src/modules/attendees/lib/item-assignment/approved-quantity.test.ts
```

Grep for remaining importers and remove them: `grep -rn "approved-quantity\|planApprovedQuantityChange\|planPendingReviewSplit" apps/dashboard/src`. The popover (F7) is the only consumer; its call sites change there.

- [ ] **Step 5: Typecheck**

Run: `pnpm --filter @runsheet/dashboard exec tsc --noEmit -p tsconfig.json`
Expected: PASS (may surface popover call-site errors — those are fixed in F7; if executing F3 alone, temporarily adapt the popover call sites to the new signatures, then polish visuals in F7).

- [ ] **Step 6: Commit**

```bash
git add -A apps/dashboard/src/modules/attendees
git commit -m "refactor(dashboard): route cell review/quantity through atomic backend mutations"
```

---

### Task F4: Header decision + scope line

**Files:**
- Modify: `apps/dashboard/src/modules/attendees/components/attendee-detail-page/attendee-detail-header.tsx`

**Interfaces:** consumes `editing.canApproveItems`, `editing.pendingItemCount` (existing).

- [ ] **Step 1: Primary label always "Approve"**

At `attendee-detail-header.tsx:339-341`, remove the `includesItems` branch that selects `actionBar.approveAll`; always use `t("attendees.actionBar.approve")`.

- [ ] **Step 2: Scope line (E: none when no pending)**

Replace the caption composition (`attendee-detail-header.tsx:277-289`) so:
- `canApproveItems && count > 0` → `pl(count, "attendees.actionBar.approveScopeAlsoApproves")` → "Also approves {count} pending allocations".
- `!canApproveItems && count > 0` → existing `approveScopeAttendeeOnly` → "Only approves attendee · {count} allocations remain pending".
- `count === 0` → `null` (render no caption element).

Keep the existing `pl()` pluralization helper and the `captionEl` placement (below buttons desktop, above mobile). Decline dialog body already branches (`declineConfirmBody` vs `...AttendeeOnly`) — no change beyond wording verified in F1.

- [ ] **Step 3: Update the pending-header story** — covered in F8. Typecheck now:

Run: `pnpm --filter @runsheet/dashboard exec tsc --noEmit -p tsconfig.json`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add apps/dashboard/src/modules/attendees/components/attendee-detail-page/attendee-detail-header.tsx
git commit -m "feat(dashboard): compact attendee header decision + honest scope line"
```

---

### Task F5: Pending banner

**Files:**
- Modify: `apps/dashboard/src/modules/attendees/components/attendee-detail-page/attendee-assigned-items-section.tsx`

- [ ] **Step 1: Rebuild the banner body**

Replace the banner block (`attendee-assigned-items-section.tsx:285-316`). Structure (keep the amber dot + `bg-status-yellow`):
- Title: `pl(pending, "attendees.items.pendingReviewTitle")` → "{n} allocations need review".
- Description line (muted, `text-text-3`): `t("attendees.items.pendingReviewDescription")`.
- Action row:
  - Primary small button "Approve pending" (`t("attendees.items.approvePending")`) — render ONLY when `!attendeePending` (existing gate at line 299), onClick `itemEditing.onApprovePending(...)` per the new cell-agnostic bulk path (keep using the existing `onApproveRecords("pending-review-banner", allPendingIds)` — this bulk path may stay on the id-list mutation since it spans multiple cells; leave it unchanged).
  - Ghost/link button "Review individually" (`t("attendees.items.reviewIndividually")`) — always shown when `pending > 0`. onClick focuses the first pending cell: give the matrix container a ref and the first pending trigger a stable id/attribute; the handler does `firstPendingCell?.scrollIntoView({ block: "center" })` then `.focus()`.

- [ ] **Step 2: First-pending-cell focus target (F)**

Add a `data-pending-cell="first"` attribute (or a ref registered via context) to the first reviewable cell trigger in `item-assignment-table.tsx` renderCell (the trigger already exists, §3 of the spec map). The banner's "Review individually" queries `matrixRef.current?.querySelector('[data-pending-cell="first"]')`.

- [ ] **Step 3: Typecheck + commit**

Run: `pnpm --filter @runsheet/dashboard exec tsc --noEmit -p tsconfig.json`

```bash
git add apps/dashboard/src/modules/attendees/components/attendee-detail-page/attendee-assigned-items-section.tsx apps/dashboard/src/modules/attendees/components/item-assignment/item-assignment-table.tsx
git commit -m "feat(dashboard): action-oriented pending allocations banner"
```

---

### Task F6: Matrix cell affordance

**Files:**
- Modify: `apps/dashboard/src/modules/attendees/components/item-assignment/item-assignment-table.tsx`, `item-assignment-cells.tsx`

- [ ] **Step 1: Full-cell hover/focus**

On the popover trigger (`item-assignment-table.tsx:329-333` `triggerClassName`) add a subtle full-cell hover/focus background for reviewable (pending>0 && canApprove) cells, alongside the existing `focus-visible:ring-2 focus-visible:ring-brand`: append `hover:bg-hover rounded-sm transition-colors` (use the repo's `hover` token; confirm in `packages/ui/CLAUDE.md`). Non-reviewable cells keep the current styling.

- [ ] **Step 2: aria/title (not colour-alone)**

Update the cell aria/title builder (`attendee-assigned-items-section.tsx:140-180`, `cellBreakdownText`/`cellAriaLabel`) so a reviewable cell's label reads `"{n} pending approval · click to review"` using `pl(n, "attendees.items.cellPendingReviewAria")` + " · " + `t("attendees.items.cellPendingReviewHint")`. Non-reviewable cells keep the breakdown text.

- [ ] **Step 3: Typecheck + commit**

Run: `pnpm --filter @runsheet/dashboard exec tsc --noEmit -p tsconfig.json`

```bash
git add apps/dashboard/src/modules/attendees/components/item-assignment/item-assignment-table.tsx apps/dashboard/src/modules/attendees/components/item-assignment/item-assignment-cells.tsx apps/dashboard/src/modules/attendees/components/attendee-detail-page/attendee-assigned-items-section.tsx
git commit -m "feat(dashboard): clearer reviewable-cell hover/focus + aria"
```

---

### Task F7: Popover redesign

**Files:**
- Modify: `apps/dashboard/src/modules/attendees/components/item-assignment/allocation-cell-popover.tsx`

**Interfaces:** consumes `onReviewPending(cell)` / `onSetApprovedQuantity(cell)` (F3 shapes). The cell coordinate is available from the popover's `row`/`cell` props (`itemId`, `eventDateId`, plus `attendeeId` threaded from the section).

- [ ] **Step 1: Compact shell + header**

In `allocation-cell-popover.tsx`: shrink the close control (`:339-348`) to a small ghost icon button (`size-6`, `text-text-3 hover:text-foreground`), not the current oversized square. Tighten container spacing (reduce `space-y`/padding one step). Header keeps glyph + name + subtitle "Show 1 · Sat" (existing `:307-337`).

- [ ] **Step 2: Compact status summary (G: drop requested)**

Replace the breakdown rows (`:358-386`) with a two-line summary: line 1 = pending review count (when reviewMode) via `attendees.items.status.pending`; line 2 = "{approved} approved · {issued} issued" (omit the requested row entirely). Use `text-text-3 text-xs`.

- [ ] **Step 3: Review control + grouped decision row**

In review mode (`:389-437`), lighten the amber container (thin accent: `border-l-2 border-status-yellow bg-status-yellow/5 pl-3`, not a heavy filled card). Keep the "Approve quantity" label + `CountInput` stepper (default = pending count, min 0 max pending). Directly BELOW the control, render a single decision row:

```tsx
<div className="flex items-center gap-2">
  <button
    type="button"
    className="inline-flex h-8 items-center rounded-md bg-status-green px-3 text-sm font-medium text-white hover:bg-status-green/90"
    onClick={() =>
      onReviewPending({
        attendeeId, itemId: row.itemId, eventDateId: cell.eventDateId,
        approveQuantity: approveCount, declineCount,
      })
    }
  >
    {declineCount === 0
      ? pl(approveCount, "attendees.items.approvePending")           // "Approve {count} pending"
      : t("attendees.items.approveSplit", { approve: approveCount, decline: declineCount })}
  </button>
  <button
    type="button"
    className="inline-flex h-8 items-center rounded-md border border-border-2 px-3 text-sm text-text-2 hover:bg-hover"
    onClick={() =>
      onReviewPending({
        attendeeId, itemId: row.itemId, eventDateId: cell.eventDateId,
        approveQuantity: 0, declineCount: pending,
      })
    }
  >
    {t("attendees.items.declineAll")}  {/* add key: "Decline all" */}
  </button>
</div>
{declineCount > 0 ? (
  <p className="mt-1 text-text-3 text-xs">
    {pl(declineCount, "attendees.items.reviewRemainderHint")}       // "Remaining {count} will be declined."
  </p>
) : null}
```

`declineCount = Math.max(0, pending - approveCount)` (compute inline — this is the only surviving bit of the deleted planner; no shared module needed). Add the `declineAll: "Decline all"` i18n key in F1.

- [ ] **Step 4: Approved mode**

When `!reviewMode && canApprove` (`:442-456`): keep "Approved quantity" + `CountInput` (min = issued count). On commit call:

```tsx
onSetApprovedQuantity({
  attendeeId, itemId: row.itemId, eventDateId: cell.eventDateId, quantity: target,
});
```

Keep the debounce. Metadata (Source · Manual, Last updated — `:464-487`) moves to sit BELOW the actions; Revoke (issued/approved cells) stays as the approved-cell destructive action.

- [ ] **Step 5: Verify in Storybook** (F8 adds/updates the stories that assert this). Typecheck:

Run: `pnpm --filter @runsheet/dashboard exec tsc --noEmit -p tsconfig.json`

- [ ] **Step 6: Commit**

```bash
git add apps/dashboard/src/modules/attendees/components/item-assignment/allocation-cell-popover.tsx packages/i18n/src/locales/en/attendees.ts
git commit -m "feat(dashboard): compact allocation popover with grouped review decision"
```

---

### Task F8: Stories

**Files:**
- Modify: `attendee-detail-page.stories.tsx`, `item-assignment-table.stories.tsx`, `attendee-detail-page-sample-data.ts`

- [ ] **Step 1: Update existing assertions to new copy**

- `PendingDecisionHeader` (~1315): assert primary "Approve" (not "Approve all") + caption "Also approves 2 pending allocations".
- `PendingReviewMode` (~1282): banner "2 allocations need review" + description + (attendee pending →) no primary CTA + "Review individually" present.
- Popover review interaction: assert grouped "Approve 1 · decline 1" + "Remaining 1 will be declined." + a "Decline all" button beside Approve.

- [ ] **Step 2: Add the missing permission-limited story**

Add `PendingDecisionHeaderItemsLocked`: `editing` stub with `canApprove: true, canDecline: true, canApproveItems: false, pendingItemCount: 2`. Assert primary "Approve" + caption "Only approves attendee · 2 allocations remain pending". (This path is currently untested — spec gap.)

- [ ] **Step 3: Add reactivated-declined + issued-read-only coverage**

- Reactivated state: a `MixedStatuses`-style story where a cell has approved + declined rows and the popover shows the approved-quantity stepper (increasing reuses declined — behaviour is backend-tested; the story asserts the stepper renders and is not capped by a "requested" column).
- Keep `IssuedItemsReadOnly` (~1256): assert issued breakdown line, approved-quantity min clamps at issued, and NO issue actions.

- [ ] **Step 4: Run the story suites**

Run: `pnpm --filter @runsheet/dashboard storybook:test item-assignment-table.stories attendee-detail-page.stories`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/dashboard/src/modules/attendees/components
git commit -m "test(dashboard): stories for redesigned header, banner, popover, permission-limited"
```

---

### Task F9: Full validation

- [ ] **Step 1: Run the gates**

```bash
pnpm --filter @runsheet/dashboard exec tsc --noEmit -p tsconfig.json
pnpm --filter @runsheet/dashboard exec tsc --noEmit -p tsconfig.tools.json
pnpm lint
pnpm --filter @runsheet/dashboard test
pnpm --filter @runsheet/dashboard storybook:test
pnpm codegen:check
```

Expected: all PASS. Fix and re-run until green.

- [ ] **Step 2: Verify in the running app**

Follow the preview workflow: open a pending attendee, confirm header "Approve" + "Also approves N pending allocations"; open a pending cell, confirm the compact popover with grouped Approve/Decline and the partial-grant label; approve a partial and confirm the matrix + counts update.

- [ ] **Step 3: Commit any fixups**

```bash
git add -A && git commit -m "chore(dashboard): validation fixups for allocation review redesign"
```

---

## Self-Review

- **Spec coverage:** header (F4), banner (F5), cell affordance (F6), popover redesign + grouped decision (F7), client rewire onto atomic mutations + planner deletion (F2/F3), copy (F1), stories incl. permission-limited + partial-grant + issued read-only (F8), validation (F9). ✓
- **Type consistency:** the cell-coordinate shape `{ attendeeId, itemId, eventDateId, approveQuantity|quantity }` is identical across F2 (hooks), F3 (actions/view-model), F7 (call sites). `declineCount` is passed for success-key selection + hint only.
- **Placeholders:** gql `persisted` hashes and the exact `run`/fragment import names are marked "mirror the sibling file" — deliberate, because the persisted-op hash is codegen-produced and the sibling is the exact template; not deferred logic.

## Notes for the implementer

- Read the sibling files named in each task before editing — `assigned-item-status.ts` (gql), the existing `use-assigned-item-mutations.ts` wrapper, and the current `allocation-cell-popover.tsx` structure — and match their conventions.
- The multi-cell "Approve pending" banner bulk action may stay on the existing id-list mutation (it spans cells); only the per-cell review + quantity paths move to the new mutations.
- Do not introduce `*.test.tsx` — story states are the sanctioned component-test surface.
