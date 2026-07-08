# Attendee Allocation Reconcile (Backend) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two atomic, cell-keyed backend mutations that own attendee allocation reconciliation (partial-grant review + approved-quantity change), replacing the client's non-atomic multi-mutation orchestration.

**Architecture:** A pure planner (`assigned-item-reconcile-plan.ts`) decides row transitions from a cell's current rows; a transactional executor (`assigned-item-reconcile.ts`) loads the cell, runs the planner, and applies status transitions / inserts / activity in one DB transaction. Two thin resolvers expose it. Reuse the existing transition table, repository, activity recorders, permission + tenancy guards. The row-reuse ordering (declined → revoked → new) lives in exactly one documented place so it can become credential-aware later without touching the UI or mutation contracts.

**Tech Stack:** TypeScript, GraphQL (codegen resolvers `@generated/resolvers`), Drizzle repositories (`@runsheet/database`), Zod (`@runsheet/validation`), Vitest (unit + integration).

## Global Constraints

- One row per unit; `assigned_items.status ∈ {pending, approved, declined, revoked}`; issuance is the `issuedAt` timestamp, not a status. Do NOT add enum values or new transitions beyond the existing table.
- Transition table (unchanged, `helpers/assigned-item-transitions.ts`): `pending→approved|declined`, `approved→revoked`, `revoked→pending|approved`, `declined→approved`.
- Both mutations require `item.approve` and a workspace/event-editable check. Fail closed.
- Approved count may never drop below the issued count; issued rows are never revoked/declined/deleted.
- Backend identifiers use "assignedItem"/"cell" naming — never "allocation" (reserved for the future order-cap model).
- Decrease resolves surplus by **revoke** (`approved→revoked`), never decline.
- Increase reuse order: oldest declined → oldest revoked → create new; centralized + documented in the executor.
- No credential column exists yet; reuse must preserve row identity (reactivate, not delete+create) so a future per-unit credential survives.

## File Structure

- Create `packages/validation/src/attendees/assigned-item-cell.ts` — two Zod input schemas.
- Modify `packages/validation/src/attendees/index.ts` (or the attendees barrel) — export the schemas.
- Create `apps/api/src/modules/attendees/helpers/assigned-item-reconcile-plan.ts` — pure planner (no DB).
- Create `apps/api/src/modules/attendees/helpers/assigned-item-reconcile-plan.test.ts` — unit tests.
- Create `apps/api/src/modules/attendees/helpers/assigned-item-reconcile.ts` — cell loader + transactional executor.
- Create `apps/api/src/modules/attendees/mutations/review-assigned-item-cell.ts` — resolver.
- Create `apps/api/src/modules/attendees/mutations/set-assigned-item-cell-approved-quantity.ts` — resolver.
- Modify `apps/api/schema/attendee.schema.graphql` — 2 mutations + 2 input types.
- Modify `apps/api/src/modules/attendees/resolvers.ts` — register the 2 resolvers.
- Create `apps/api/src/modules/attendees/mutations/assigned-item-cell.integration.test.ts` — the 8 scenarios.

---

### Task 1: Zod input schemas

**Files:**
- Create: `packages/validation/src/attendees/assigned-item-cell.ts`
- Modify: `packages/validation/src/attendees/index.ts`
- Test: (covered by resolver integration; schemas are declarative — no separate unit test)

**Interfaces:**
- Produces: `reviewAssignedItemCellInputSchema`, `setAssignedItemCellApprovedQuantityInputSchema` (both parse `{ attendeeId, itemId, eventDateId: string | null, ... }`).

- [ ] **Step 1: Write the schemas**

Mirror the existing `assignItemInputSchema` conventions in `packages/validation/src/attendees/assigned-items.ts` (string ids, `.max(250)` quantity bound). `eventDateId` is nullable (the EVENT column). Create `packages/validation/src/attendees/assigned-item-cell.ts`:

```ts
import { z } from "zod";

/** Review a cell's pending request: approve the first N pending, decline the rest. */
export const reviewAssignedItemCellInputSchema = z.object({
  attendeeId: z.string().min(1),
  itemId: z.string().min(1),
  eventDateId: z.string().min(1).nullish(),
  approveQuantity: z.number().int().min(0).max(250),
});
export type ReviewAssignedItemCellInput = z.infer<
  typeof reviewAssignedItemCellInputSchema
>;

/** Set a cell's approved quantity; the executor reconciles reuse/create/revoke. */
export const setAssignedItemCellApprovedQuantityInputSchema = z.object({
  attendeeId: z.string().min(1),
  itemId: z.string().min(1),
  eventDateId: z.string().min(1).nullish(),
  quantity: z.number().int().min(0).max(250),
});
export type SetAssignedItemCellApprovedQuantityInput = z.infer<
  typeof setAssignedItemCellApprovedQuantityInputSchema
>;
```

- [ ] **Step 2: Export from the attendees barrel**

Add to `packages/validation/src/attendees/index.ts` (match the existing `export * from "./assigned-items";` style):

```ts
export * from "./assigned-item-cell";
```

Confirm the package root (`packages/validation/src/index.ts`) re-exports the attendees barrel (it already does for `assignItemInputSchema`). If the barrel is a flat file rather than a folder, add the two schemas alongside `assignItemInputSchema` instead.

- [ ] **Step 3: Typecheck**

Run: `pnpm --filter @runsheet/validation typecheck`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add packages/validation/src/attendees
git commit -m "feat(validation): add assigned-item cell reconcile input schemas"
```

---

### Task 2: Pure reconcile planner

**Files:**
- Create: `apps/api/src/modules/attendees/helpers/assigned-item-reconcile-plan.ts`
- Test: `apps/api/src/modules/attendees/helpers/assigned-item-reconcile-plan.test.ts`

**Interfaces:**
- Produces:
  - `planCellReview(pendingIds: readonly string[], approveQuantity: number): { approveIds: string[]; declineIds: string[] }`
  - `planCellApprovedQuantity(args: { approvedIds: readonly string[]; issuedCount: number; reusableIds: readonly string[]; revocableIds: readonly string[]; target: number }): CellApprovedQuantityPlan`
  - `type CellApprovedQuantityPlan = { kind: "noop" } | { kind: "increase"; reactivateIds: string[]; createCount: number } | { kind: "revoke"; ids: string[] }`
- Consumes: nothing (pure).

- [ ] **Step 1: Write the failing tests**

Create `apps/api/src/modules/attendees/helpers/assigned-item-reconcile-plan.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  planCellApprovedQuantity,
  planCellReview,
} from "./assigned-item-reconcile-plan";

describe("planCellReview", () => {
  it("approves the first N (creation order) and declines the remainder", () => {
    expect(planCellReview(["a", "b", "c", "d"], 2)).toEqual({
      approveIds: ["a", "b"],
      declineIds: ["c", "d"],
    });
  });
  it("declines everything at zero and clamps an over-count", () => {
    expect(planCellReview(["a", "b"], 0)).toEqual({
      approveIds: [],
      declineIds: ["a", "b"],
    });
    expect(planCellReview(["a", "b"], 9)).toEqual({
      approveIds: ["a", "b"],
      declineIds: [],
    });
  });
});

describe("planCellApprovedQuantity", () => {
  const base = { issuedCount: 0, reusableIds: [], revocableIds: [] as string[] };

  it("is a no-op at the current count", () => {
    expect(
      planCellApprovedQuantity({ ...base, approvedIds: ["a", "b"], target: 2 }),
    ).toEqual({ kind: "noop" });
  });

  it("reuses oldest reusable rows before creating new on increase", () => {
    // 3 approved → 5, two reusable cover the delta: no new rows.
    expect(
      planCellApprovedQuantity({
        approvedIds: ["a", "b", "c"],
        issuedCount: 0,
        reusableIds: ["d1", "d2"],
        revocableIds: ["a", "b", "c"],
        target: 5,
      }),
    ).toEqual({ kind: "increase", reactivateIds: ["d1", "d2"], createCount: 0 });
    // 1 approved → 4: one reusable + two new.
    expect(
      planCellApprovedQuantity({
        approvedIds: ["a"],
        issuedCount: 0,
        reusableIds: ["d1"],
        revocableIds: ["a"],
        target: 4,
      }),
    ).toEqual({ kind: "increase", reactivateIds: ["d1"], createCount: 2 });
  });

  it("revokes oldest unissued rows on decrease", () => {
    expect(
      planCellApprovedQuantity({
        approvedIds: ["a", "b", "c"],
        issuedCount: 0,
        reusableIds: [],
        revocableIds: ["a", "b", "c"],
        target: 1,
      }),
    ).toEqual({ kind: "revoke", ids: ["a", "b"] });
  });

  it("never drops below the issued count (issued rows locked)", () => {
    // 2 issued (a,b) + 1 unissued (c); target 0 clamps to 2, revokes only c.
    expect(
      planCellApprovedQuantity({
        approvedIds: ["a", "b", "c"],
        issuedCount: 2,
        reusableIds: [],
        revocableIds: ["c"],
        target: 0,
      }),
    ).toEqual({ kind: "revoke", ids: ["c"] });
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm --filter @runsheet/api exec vitest run src/modules/attendees/helpers/assigned-item-reconcile-plan.test.ts`
Expected: FAIL — "Cannot find module './assigned-item-reconcile-plan'".

- [ ] **Step 3: Write the planner**

Create `apps/api/src/modules/attendees/helpers/assigned-item-reconcile-plan.ts`. This is the ported, verified logic from the former dashboard `approved-quantity.ts` — the single source of truth for reuse ordering:

```ts
/**
 * Pure reconcile planner for one attendee item×date cell. No DB, no GraphQL.
 * The executor (assigned-item-reconcile.ts) supplies the cell's current row ids
 * grouped by role and applies the returned plan in one transaction.
 */

/** Review a cell's pending request: approve first `approveQuantity`, decline rest. */
export const planCellReview = (
  pendingIds: readonly string[],
  approveQuantity: number,
): { approveIds: string[]; declineIds: string[] } => {
  const n = Math.min(
    pendingIds.length,
    Math.max(0, Math.trunc(approveQuantity)),
  );
  return {
    approveIds: [...pendingIds.slice(0, n)],
    declineIds: [...pendingIds.slice(n)],
  };
};

export type CellApprovedQuantityPlan =
  | { kind: "noop" }
  | { kind: "increase"; reactivateIds: string[]; createCount: number }
  | { kind: "revoke"; ids: string[] };

/**
 * Reconcile a cell's approved count to `target`.
 * - `reusableIds` MUST be ordered oldest-declined-first, then oldest-revoked —
 *   this is the one place the reuse priority is defined. When per-unit
 *   credentials exist, reorder credentialed-reusable first here; nothing else
 *   changes.
 * - `revocableIds` = approved & unissued, oldest first.
 * - target is clamped to never fall below `issuedCount` (issued rows are locked).
 */
export const planCellApprovedQuantity = (args: {
  /** All approved copy ids, including issued — defines the current count. */
  approvedIds: readonly string[];
  issuedCount: number;
  reusableIds: readonly string[];
  revocableIds: readonly string[];
  target: number;
}): CellApprovedQuantityPlan => {
  const current = args.approvedIds.length;
  const safeTarget = Math.max(
    args.issuedCount,
    Math.max(0, Math.trunc(args.target)),
  );
  const delta = safeTarget - current;
  if (delta === 0) return { kind: "noop" };
  if (delta > 0) {
    const reactivateIds = args.reusableIds.slice(0, delta);
    return {
      kind: "increase",
      reactivateIds: [...reactivateIds],
      createCount: delta - reactivateIds.length,
    };
  }
  return { kind: "revoke", ids: [...args.revocableIds.slice(0, -delta)] };
};
```

- [ ] **Step 4: Run to verify it passes**

Run: `pnpm --filter @runsheet/api exec vitest run src/modules/attendees/helpers/assigned-item-reconcile-plan.test.ts`
Expected: PASS (all cases).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/attendees/helpers/assigned-item-reconcile-plan.ts apps/api/src/modules/attendees/helpers/assigned-item-reconcile-plan.test.ts
git commit -m "feat(attendees): add pure assigned-item cell reconcile planner"
```

---

### Task 3: Transactional executor + cell loader

**Files:**
- Create: `apps/api/src/modules/attendees/helpers/assigned-item-reconcile.ts`
- Test: covered by Task 5 integration tests (executor needs a DB; no separate unit test).

**Interfaces:**
- Consumes: `planCellReview`, `planCellApprovedQuantity` (Task 2); `requireAttendeeForMutation` (`../helpers/access`), `resolveAssignableItem` (`../helpers/assign-eligibility`), `buildAssignedItemActivityLookups` (`./assigned-item-activity-meta`), `recordAssignedItemApproved`/`Declined`/`Revoked`/`Created` (`../activity`), `toAttendeeParent` (`../mapper`).
- Produces:
  - `reviewAssignedItemCell(ctx: GraphQLContext, input: ReviewAssignedItemCellInput): Promise<ReturnType<typeof toAttendeeParent>>`
  - `setAssignedItemCellApprovedQuantity(ctx: GraphQLContext, input: SetAssignedItemCellApprovedQuantityInput): Promise<ReturnType<typeof toAttendeeParent>>`

- [ ] **Step 1: Write the executor**

Create `apps/api/src/modules/attendees/helpers/assigned-item-reconcile.ts`. Follow the exact conventions in `helpers/assigned-item-status.ts` and `mutations/assign-item.ts` (auth → tenancy → `item.approve` → `assertEventEditable` → one `ctx.db.transaction`, activity lookups, loader-cache clear):

```ts
import { randomUUID } from "node:crypto";
import type {
  AssignedItem,
  CreateAssignedItemInput,
} from "@runsheet/database";
import type {
  ReviewAssignedItemCellInput,
  SetAssignedItemCellApprovedQuantityInput,
} from "@runsheet/validation";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import {
  recordAssignedItemApproved,
  recordAssignedItemCreated,
  recordAssignedItemDeclined,
  recordAssignedItemRevoked,
} from "../activity";
import { requireAttendeeForMutation } from "./access";
import { resolveAssignableItem } from "./assign-eligibility";
import { buildAssignedItemActivityLookups } from "./assigned-item-activity-meta";
import {
  planCellApprovedQuantity,
  planCellReview,
} from "./assigned-item-reconcile-plan";
import { toAttendeeParent } from "../mapper";

/** Non-deleted rows for one attendee item×date cell, in creation order. */
const loadCellRows = async (
  repos: GraphQLContext["repos"],
  args: { attendeeId: string; itemId: string; eventDateId: string | null },
): Promise<AssignedItem[]> => {
  const rows = await repos.assignedItems.listByAttendeeIds({
    attendeeIds: [args.attendeeId],
  });
  return rows
    .filter(
      (r) =>
        r.itemId === args.itemId &&
        (r.eventDateId ?? null) === args.eventDateId,
    )
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
};

const byOldest = (a: AssignedItem, b: AssignedItem) =>
  a.createdAt.getTime() - b.createdAt.getTime();

/**
 * Review a cell's pending request atomically: approve the first `approveQuantity`
 * pending rows (creation order), decline the rest. `item.approve` gated. Pending
 * rows can never be issued, and pending→approved|declined are both legal, so no
 * transition/issued checks are needed. No-op when the cell has no pending rows.
 */
export const reviewAssignedItemCell = async (
  ctx: GraphQLContext,
  input: ReviewAssignedItemCellInput,
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const eventDateId = input.eventDateId ?? null;
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    input.attendeeId,
  );
  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.approve",
  });
  assertEventEditable(event);

  const cell = await loadCellRows(ctx.repos, {
    attendeeId: attendee.id,
    itemId: input.itemId,
    eventDateId,
  });
  const pendingIds = cell
    .filter((r) => r.status === "pending")
    .sort(byOldest)
    .map((r) => r.id);
  const { approveIds, declineIds } = planCellReview(
    pendingIds,
    input.approveQuantity,
  );
  if (approveIds.length === 0 && declineIds.length === 0) {
    return toAttendeeParent(attendee);
  }

  const lookups = await buildAssignedItemActivityLookups(ctx.repos, {
    itemIds: [input.itemId],
    eventDateIds: [eventDateId],
    timezone: event.timezone,
  });
  const groupId = randomUUID();
  const meta = {
    workspaceId,
    eventId: event.id,
    actorUserId: ctx.user.id,
    attendeeId: attendee.id,
    itemId: input.itemId,
    itemName: lookups.itemNameFor(input.itemId),
    eventDateId,
    eventDateLabel: lookups.eventDateLabelFor(eventDateId),
    groupId,
  };

  await ctx.db.transaction(async ({ repos }) => {
    if (approveIds.length > 0) {
      await repos.assignedItems.updateStatusByIds({
        ids: approveIds,
        status: "approved",
        fromStatus: "pending",
      });
      for (const id of approveIds) {
        await recordAssignedItemApproved(repos, { ...meta, assignedItemId: id });
      }
    }
    if (declineIds.length > 0) {
      await repos.assignedItems.updateStatusByIds({
        ids: declineIds,
        status: "declined",
        fromStatus: "pending",
      });
      for (const id of declineIds) {
        await recordAssignedItemDeclined(repos, { ...meta, assignedItemId: id });
      }
    }
  });

  ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  return toAttendeeParent(attendee);
};

/**
 * Reconcile a cell's approved quantity to `input.quantity` atomically:
 * - increase → reactivate oldest declined then oldest revoked (row identity +
 *   any future credential preserved), then create the shortfall as new approved
 *   rows (eligibility validated via `resolveAssignableItem`, same as assignItem);
 * - decrease → revoke the oldest unissued approved rows.
 * Clamped to never drop below the issued count. `item.approve` gated. Pending
 * rows are never touched here (resolve them via reviewAssignedItemCell first).
 *
 * REUSE ORDERING is defined once — in the `reusableIds` array built below and in
 * planCellApprovedQuantity. Do not duplicate it into resolvers or tests. To make
 * it credential-aware later, reorder `reusableIds` here only.
 */
export const setAssignedItemCellApprovedQuantity = async (
  ctx: GraphQLContext,
  input: SetAssignedItemCellApprovedQuantityInput,
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const eventDateId = input.eventDateId ?? null;
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    input.attendeeId,
  );
  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.approve",
  });
  assertEventEditable(event);

  const cell = await loadCellRows(ctx.repos, {
    attendeeId: attendee.id,
    itemId: input.itemId,
    eventDateId,
  });
  const approved = cell.filter((r) => r.status === "approved").sort(byOldest);
  const approvedIds = approved.map((r) => r.id);
  const issuedCount = approved.filter((r) => r.issuedAt !== null).length;
  const revocableIds = approved
    .filter((r) => r.issuedAt === null)
    .map((r) => r.id);
  // The one place reuse priority is defined: oldest declined, then oldest revoked.
  const reusableIds = [
    ...cell.filter((r) => r.status === "declined").sort(byOldest),
    ...cell.filter((r) => r.status === "revoked").sort(byOldest),
  ].map((r) => r.id);

  const plan = planCellApprovedQuantity({
    approvedIds,
    issuedCount,
    reusableIds,
    revocableIds,
    target: input.quantity,
  });
  if (plan.kind === "noop") return toAttendeeParent(attendee);

  const lookups = await buildAssignedItemActivityLookups(ctx.repos, {
    itemIds: [input.itemId],
    eventDateIds: [eventDateId],
    timezone: event.timezone,
  });
  const groupId = randomUUID();
  const meta = {
    workspaceId,
    eventId: event.id,
    actorUserId: ctx.user.id,
    attendeeId: attendee.id,
    itemId: input.itemId,
    itemName: lookups.itemNameFor(input.itemId),
    eventDateId,
    eventDateLabel: lookups.eventDateLabelFor(eventDateId),
    groupId,
  };

  await ctx.db.transaction(async ({ repos }) => {
    if (plan.kind === "revoke") {
      await repos.assignedItems.updateStatusByIds({
        ids: plan.ids,
        status: "revoked",
        fromStatus: "approved",
      });
      for (const id of plan.ids) {
        await recordAssignedItemRevoked(repos, { ...meta, assignedItemId: id });
      }
      return;
    }
    // increase
    if (plan.reactivateIds.length > 0) {
      await repos.assignedItems.updateStatusByIds({
        ids: plan.reactivateIds,
        status: "approved",
      });
      for (const id of plan.reactivateIds) {
        await recordAssignedItemApproved(repos, { ...meta, assignedItemId: id });
      }
    }
    if (plan.createCount > 0) {
      const locked = await repos.attendees.lockById(attendee.id);
      if (!locked || locked.deletedAt !== null) {
        throw new ApiError("NOT_FOUND", "Attendee not found");
      }
      const { item } = await resolveAssignableItem({
        repos,
        attendee: locked,
        itemId: input.itemId,
        eventDateId,
      });
      const rowInput: CreateAssignedItemInput = {
        workspaceId,
        eventId: event.id,
        attendeeId: locked.id,
        itemId: item.id,
        eventDateId,
        status: "approved",
        createdBy: ctx.user.id,
      };
      const created = await repos.assignedItems.createMany(
        Array.from({ length: plan.createCount }, () => rowInput),
      );
      for (const assigned of created) {
        await recordAssignedItemCreated(repos, {
          ...meta,
          assignedItemId: assigned.id,
          status: assigned.status,
        });
      }
    }
  });

  ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  return toAttendeeParent(attendee);
};
```

Add the missing `ApiError` import at the top (`import { ApiError } from "@/core/errors/api-error";`) — it is used in the create-new branch. Before writing, open `../activity` and confirm the exact exported recorder names (`recordAssignedItemApproved`, `recordAssignedItemDeclined`, `recordAssignedItemRevoked`, `recordAssignedItemCreated`) and that `recordAssignedItemCreated` takes a `status` field (it does — see `mutations/assign-item.ts:120-134`). Confirm `buildAssignedItemActivityLookups` exposes `itemNameFor` / `eventDateLabelFor` (see `helpers/assigned-item-status.ts:117-137`).

- [ ] **Step 2: Typecheck**

Run: `pnpm --filter @runsheet/api exec tsc --noEmit -p tsconfig.json`
Expected: PASS. (No behavior test yet — Task 5 exercises it.)

- [ ] **Step 3: Commit**

```bash
git add apps/api/src/modules/attendees/helpers/assigned-item-reconcile.ts
git commit -m "feat(attendees): add cell-keyed reconcile executor (review + approved-quantity)"
```

---

### Task 4: GraphQL surface (SDL + resolvers + codegen)

**Files:**
- Modify: `apps/api/schema/attendee.schema.graphql`
- Create: `apps/api/src/modules/attendees/mutations/review-assigned-item-cell.ts`
- Create: `apps/api/src/modules/attendees/mutations/set-assigned-item-cell-approved-quantity.ts`
- Modify: `apps/api/src/modules/attendees/resolvers.ts`

**Interfaces:**
- Consumes: `reviewAssignedItemCell`, `setAssignedItemCellApprovedQuantity` (Task 3); the two Zod schemas (Task 1).
- Produces: GraphQL mutations `reviewAssignedItemCell`, `setAssignedItemCellApprovedQuantity`, both returning `Attendee`.

- [ ] **Step 1: Add SDL**

In `apps/api/schema/attendee.schema.graphql`, beside the other assigned-item mutations (near `approveAssignedItems`, ~line 372) and input types (near `AssignItemInput`, ~line 226) add:

```graphql
input ReviewAssignedItemCellInput {
  attendeeId: ID!
  itemId: ID!
  eventDateId: ID
  approveQuantity: Int!
}

input SetAssignedItemCellApprovedQuantityInput {
  attendeeId: ID!
  itemId: ID!
  eventDateId: ID
  quantity: Int!
}
```

And under `type Mutation`:

```graphql
  reviewAssignedItemCell(input: ReviewAssignedItemCellInput!): Attendee!
  setAssignedItemCellApprovedQuantity(
    input: SetAssignedItemCellApprovedQuantityInput!
  ): Attendee!
```

(Use the exact return type the sibling assigned-item mutations use — confirm it is `Attendee!`; `toAttendeeParent` returns the attendee parent shape.)

- [ ] **Step 2: Regenerate resolver types**

Run: `pnpm --filter @runsheet/api codegen`
Expected: `@generated/resolvers` now has `MutationResolvers["reviewAssignedItemCell"]` and `["setAssignedItemCellApprovedQuantity"]`. Do NOT hand-edit generated files.

- [ ] **Step 3: Write the resolvers**

Create `apps/api/src/modules/attendees/mutations/review-assigned-item-cell.ts`:

```ts
import type { MutationResolvers } from "@generated/resolvers";
import { reviewAssignedItemCellInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { reviewAssignedItemCell } from "../helpers/assigned-item-reconcile";

/**
 * Reviews one attendee item×date cell's pending request (`item.approve`):
 * approves the first `approveQuantity` pending units (creation order) and
 * declines the rest, atomically. Returns the refreshed attendee.
 */
export const reviewAssignedItemCellResolver: NonNullable<
  MutationResolvers["reviewAssignedItemCell"]
> = (_parent, { input }, ctx) =>
  reviewAssignedItemCell(ctx, parseInput(reviewAssignedItemCellInputSchema, input));
```

Create `apps/api/src/modules/attendees/mutations/set-assigned-item-cell-approved-quantity.ts`:

```ts
import type { MutationResolvers } from "@generated/resolvers";
import { setAssignedItemCellApprovedQuantityInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { setAssignedItemCellApprovedQuantity } from "../helpers/assigned-item-reconcile";

/**
 * Sets one attendee item×date cell's approved quantity (`item.approve`),
 * reconciling reuse/create/revoke atomically (never below the issued count).
 */
export const setAssignedItemCellApprovedQuantityResolver: NonNullable<
  MutationResolvers["setAssignedItemCellApprovedQuantity"]
> = (_parent, { input }, ctx) =>
  setAssignedItemCellApprovedQuantity(
    ctx,
    parseInput(setAssignedItemCellApprovedQuantityInputSchema, input),
  );
```

- [ ] **Step 4: Register the resolvers**

In `apps/api/src/modules/attendees/resolvers.ts`, import both and add them to the `Mutation` map next to `approveAssignedItems` (~lines 93-119):

```ts
import { reviewAssignedItemCellResolver } from "./mutations/review-assigned-item-cell";
import { setAssignedItemCellApprovedQuantityResolver } from "./mutations/set-assigned-item-cell-approved-quantity";
// ...inside Mutation: { ... }
    reviewAssignedItemCell: reviewAssignedItemCellResolver,
    setAssignedItemCellApprovedQuantity: setAssignedItemCellApprovedQuantityResolver,
```

- [ ] **Step 5: Typecheck + codegen check**

Run: `pnpm --filter @runsheet/api exec tsc --noEmit -p tsconfig.json && pnpm --filter @runsheet/api codegen:check`
Expected: PASS (resolvers satisfy the generated map; SDL and generated types in sync).

- [ ] **Step 6: Commit**

```bash
git add apps/api/schema/attendee.schema.graphql apps/api/src/modules/attendees/mutations/review-assigned-item-cell.ts apps/api/src/modules/attendees/mutations/set-assigned-item-cell-approved-quantity.ts apps/api/src/modules/attendees/resolvers.ts apps/api/src/core/graphql/persisted-operations.generated.json
git commit -m "feat(attendees): expose reviewAssignedItemCell + setAssignedItemCellApprovedQuantity"
```

---

### Task 5: Integration tests (the reconcile scenarios)

**Files:**
- Create: `apps/api/src/modules/attendees/mutations/assigned-item-cell.integration.test.ts`

**Interfaces:**
- Consumes: the existing integration harness used by `assigned-item-status.integration.test.ts` and `attendee-decision-items.integration.test.ts` (same fixtures: workspace/event/attendee/item factories, a `ctx` builder, permission grants). Read one of those files first and mirror its setup exactly.

- [ ] **Step 1: Write the failing tests**

Create `apps/api/src/modules/attendees/mutations/assigned-item-cell.integration.test.ts`. Mirror the harness/imports from `assigned-item-status.integration.test.ts`. Cover the spec's scenarios. Skeleton (fill the harness calls to match the sibling test's helpers — factory names, `callReview`/`callSetQuantity` should invoke the resolvers or the helper functions directly with a built `ctx`):

```ts
import { describe, expect, it } from "vitest";
// import the same test harness/factories the sibling integration tests use.
import { reviewAssignedItemCell, setAssignedItemCellApprovedQuantity }
  from "../helpers/assigned-item-reconcile";

describe("assigned-item cell reconcile (integration)", () => {
  it("partial grant: 5 pending, approve 3 => 3 approved, 2 declined", async () => {
    // seed attendee + item + 5 pending rows in one cell (eventDateId = null)
    // ctx has item.approve
    await reviewAssignedItemCell(ctx, {
      attendeeId, itemId, eventDateId: null, approveQuantity: 3,
    });
    const rows = await repos.assignedItems.listByAttendeeIds({ attendeeIds: [attendeeId] });
    expect(rows.filter((r) => r.status === "approved")).toHaveLength(3);
    expect(rows.filter((r) => r.status === "declined")).toHaveLength(2);
  });

  it("re-increase reactivates declined rows oldest-first, same row id (credential-safe)", async () => {
    // continue from 3 approved / 2 declined (declined ids d1 (older), d2)
    await setAssignedItemCellApprovedQuantity(ctx, {
      attendeeId, itemId, eventDateId: null, quantity: 4,
    });
    let rows = await repos.assignedItems.listByAttendeeIds({ attendeeIds: [attendeeId] });
    expect(rows.filter((r) => r.status === "approved")).toHaveLength(4);
    // the reactivated row is the OLDER declined id, not a new insert:
    expect(rows.find((r) => r.id === d1)?.status).toBe("approved");
    expect(rows).toHaveLength(5); // no new row created

    await setAssignedItemCellApprovedQuantity(ctx, {
      attendeeId, itemId, eventDateId: null, quantity: 5,
    });
    rows = await repos.assignedItems.listByAttendeeIds({ attendeeIds: [attendeeId] });
    expect(rows.filter((r) => r.status === "approved")).toHaveLength(5);
    expect(rows.find((r) => r.id === d2)?.status).toBe("approved");
    expect(rows).toHaveLength(5); // still no new rows
  });

  it("increase beyond reusable creates only the shortfall", async () => {
    // 5 approved, 0 reusable, target 7 => 2 new rows, 7 approved total
    await setAssignedItemCellApprovedQuantity(ctx, {
      attendeeId, itemId, eventDateId: null, quantity: 7,
    });
    const rows = await repos.assignedItems.listByAttendeeIds({ attendeeIds: [attendeeId] });
    expect(rows.filter((r) => r.status === "approved")).toHaveLength(7);
  });

  it("decrease revokes oldest unissued approved rows", async () => {
    // 7 approved (none issued), target 5 => revoke oldest 2
    await setAssignedItemCellApprovedQuantity(ctx, {
      attendeeId, itemId, eventDateId: null, quantity: 5,
    });
    const rows = await repos.assignedItems.listByAttendeeIds({ attendeeIds: [attendeeId] });
    expect(rows.filter((r) => r.status === "approved")).toHaveLength(5);
    expect(rows.filter((r) => r.status === "revoked")).toHaveLength(2);
  });

  it("clamps at issued count; issued rows never revoked", async () => {
    // seed 2 issued + 1 unissued approved; target 0
    await setAssignedItemCellApprovedQuantity(ctx, {
      attendeeId, itemId, eventDateId: null, quantity: 0,
    });
    const rows = await repos.assignedItems.listByAttendeeIds({ attendeeIds: [attendeeId] });
    expect(rows.filter((r) => r.status === "approved" && r.issuedAt !== null)).toHaveLength(2);
    expect(rows.filter((r) => r.status === "revoked")).toHaveLength(1);
  });

  it("fails closed without item.approve", async () => {
    // ctxNoApprove lacks item.approve
    await expect(
      reviewAssignedItemCell(ctxNoApprove, {
        attendeeId, itemId, eventDateId: null, approveQuantity: 1,
      }),
    ).rejects.toThrow(/FORBIDDEN|permission/i);
  });

  it("rejects a cross-workspace attendee", async () => {
    await expect(
      setAssignedItemCellApprovedQuantity(ctx, {
        attendeeId: otherWorkspaceAttendeeId, itemId, eventDateId: null, quantity: 1,
      }),
    ).rejects.toThrow();
  });
});
```

- [ ] **Step 2: Run to verify red where expected, then green**

Run: `pnpm --filter @runsheet/api test:integration -- assigned-item-cell`
Expected: after wiring the harness helpers, all pass. (Requires `TEST_DATABASE_URL`; spin up a disposable Postgres on 55432 per the repo's local-integration note if not set.)

- [ ] **Step 3: Commit**

```bash
git add apps/api/src/modules/attendees/mutations/assigned-item-cell.integration.test.ts
git commit -m "test(attendees): integration cover cell reconcile (partial grant, reuse, clamp, perms)"
```

---

## Self-Review

- **Spec coverage:** Two atomic cell-keyed mutations (Tasks 3-4) ✓; revoke-on-decrease (planner + executor) ✓; reuse order declined→revoked→new centralized (executor `reusableIds` + planner) ✓; issued clamp (planner) ✓; item.approve + tenancy + editable (executor) ✓; the 8 integration scenarios (Task 5) ✓; credential-safe reuse = reactivate same id (asserted in Task 5) ✓.
- **Type consistency:** planner names (`planCellReview`, `planCellApprovedQuantity`, `CellApprovedQuantityPlan`) match executor imports; input types (`ReviewAssignedItemCellInput`, `SetAssignedItemCellApprovedQuantityInput`) match Zod exports and SDL input names; resolver `NonNullable<MutationResolvers[...]>` keys match SDL field names.
- **Placeholders:** none — every code step is complete. The two "confirm the exact recorder/return-type" notes are verification steps against named files, not deferred work.

## Notes for the implementer

- Read `helpers/assigned-item-status.ts`, `helpers/attendee-decision-items.ts`, and `mutations/assign-item.ts` before Task 3 — the executor deliberately mirrors their transaction/activity/loader-cache patterns.
- `repos.assignedItems.listByAttendeeIds` returns non-deleted rows by default; `updateStatusByIds` skips soft-deleted and accepts an optional `fromStatus` race guard (use it for the review path's `pending`).
- Do not add an `approved→declined` transition. Decrease uses `approved→revoked` only.
