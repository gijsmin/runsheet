import { plural } from "@/copy/plural";
import type { AssignedUnit } from "../item.types";

/**
 * The units of one item on one date, collapsed into the row an operator reads.
 *
 * The server models quantity as one row per unit and has no counts of its own,
 * so every number here is derived. `issuable` is what the issue control can act
 * on: approved, not yet issued, and — critically — already acknowledged, since
 * issuing addresses server ids and a unit assigned offline hasn't got one yet.
 */
export type ItemGroup = {
  key: string;
  itemId: string;
  itemName: string;
  itemColor: string | null;
  eventDateId: string | null;
  assigned: number;
  awaitingApproval: number;
  approved: number;
  issued: number;
  /** Approved, unissued, and synced — the units an issue action can address. */
  issuableIds: readonly string[];
  /** Issued and synced — the units an undo can address, newest first. */
  issuedIds: readonly string[];
  /** Awaiting approval and synced. */
  pendingIds: readonly string[];
  /** Every unsent unit; the row shows the offline cloud while any exist. */
  unsyncedCount: number;
  /**
   * Units a quantity decrease may drop before it touches approved ones, in
   * drop order. Unsent placeholders cancel locally — nothing exists on the
   * server yet; synced pending units are removed — taking back a request the
   * server never granted. Approved units are not here: a decrease revokes
   * them from `issuableIds` (oldest first, the server's reduction rule), and
   * only under `item.approve`. Issued units are never droppable.
   */
  removableUnsentIds: readonly string[];
  removablePendingIds: readonly string[];
  /**
   * Declined-then-revoked units, oldest first — invisible in every count, but
   * a quantity increase reuses them before creating new rows so a unit's
   * identity survives a decline + re-grant cycle (the server's reactivation
   * rule). Only synced units qualify: reactivation addresses server ids.
   */
  reactivatableIds: readonly string[];
};

const groupKey = (unit: AssignedUnit): string =>
  `${unit.itemId}:${unit.eventDateId ?? ""}`;

/** A unit assigned on the device has no server id until its assign is acked. */
const isSynced = (unit: AssignedUnit): boolean => unit.pendingOp !== "assign";

/**
 * Groups an attendee's units by (item, date). Declined and revoked units are
 * excluded from every visible count — they are not an assignment any more, and
 * showing them as "0 of 1" would read as an error rather than a decision
 * already taken — but they ride along as `reactivatableIds` so a quantity
 * increase can reuse them. A group with nothing visible does not render.
 */
export const groupAssignedUnits = (
  units: readonly AssignedUnit[],
): readonly ItemGroup[] => {
  const groups = new Map<string, AssignedUnit[]>();
  for (const unit of units) {
    const key = groupKey(unit);
    const existing = groups.get(key);
    if (existing) existing.push(unit);
    else groups.set(key, [unit]);
  }

  const models: ItemGroup[] = [];
  for (const [key, rows] of groups.entries()) {
    // Oldest first, so "issue two of five" always picks the same two — a stable
    // order is the difference between a retry and a divergence.
    const all = [...rows].sort((a, b) =>
      a.createdAt === b.createdAt
        ? a.id.localeCompare(b.id)
        : a.createdAt.localeCompare(b.createdAt),
    );
    const inactive = all.filter(
      (unit) => unit.status === "DECLINED" || unit.status === "REVOKED",
    );
    const ordered = all.filter(
      (unit) => unit.status !== "DECLINED" && unit.status !== "REVOKED",
    );
    if (ordered.length === 0) continue;
    const first = ordered[0];
    const approved = ordered.filter((unit) => unit.status === "APPROVED");
    const issued = approved.filter((unit) => unit.issuedAt !== null);
    const unissued = approved.filter((unit) => unit.issuedAt === null);
    // Newest first: dropping a unit should drop the most recently added one.
    const removable = [...ordered]
      .filter((unit) => unit.issuedAt === null)
      .reverse();
    // Declined before revoked, oldest first within each — the server's
    // reactivation preference.
    const reactivatable = [
      ...inactive.filter((unit) => unit.status === "DECLINED"),
      ...inactive.filter((unit) => unit.status === "REVOKED"),
    ].filter(isSynced);

    models.push({
      key,
      itemId: first?.itemId ?? "",
      itemName: first?.itemName ?? "",
      itemColor: first?.itemColor ?? null,
      eventDateId: first?.eventDateId ?? null,
      assigned: ordered.length,
      awaitingApproval: ordered.filter((unit) => unit.status === "PENDING")
        .length,
      approved: approved.length,
      issued: issued.length,
      issuableIds: unissued.filter(isSynced).map((unit) => unit.id),
      // Newest first: undoing an issue should reverse the most recent one.
      issuedIds: issued
        .filter(isSynced)
        .map((unit) => unit.id)
        .reverse(),
      pendingIds: ordered
        .filter((unit) => unit.status === "PENDING" && isSynced(unit))
        .map((unit) => unit.id),
      unsyncedCount: ordered.filter((unit) => unit.pendingOp !== null).length,
      removableUnsentIds: removable
        .filter((unit) => !isSynced(unit))
        .map((unit) => unit.id),
      removablePendingIds: removable
        .filter((unit) => unit.status === "PENDING" && isSynced(unit))
        .map((unit) => unit.id),
      reactivatableIds: reactivatable.map((unit) => unit.id),
    });
  }
  return models;
};

export type QuantityPlan =
  | { kind: "noop" }
  | {
      kind: "increase";
      /** Declined/revoked units to restore to approved before creating new ones. */
      reactivateIds: readonly string[];
      /** Fresh units to assign after reactivation is exhausted. */
      assignQuantity: number;
    }
  | {
      kind: "decrease";
      /** Cancel these from the queued assign — the server never saw them. */
      unsentIds: readonly string[];
      /** Pending units to remove — a request taken back, not a decision. */
      removePendingIds: readonly string[];
      /** Approved units to revoke, oldest first — the server's reduction rule. */
      revokeIds: readonly string[];
    };

export type IssuedChangePlan = {
  type: "ITEM_ISSUE" | "ITEM_UNDO_ISSUE";
  unitIds: readonly string[];
  announcement: string;
};

/**
 * Turns "issued should be N" into the unit ids that get there: issue the next
 * issuable units, or undo the most recent issues. One arithmetic, because the
 * row's stepper and the detail sheet must pick the same physical units.
 */
export const planIssuedChange = (
  group: ItemGroup,
  next: number,
): IssuedChangePlan | null => {
  const delta = next - group.issued;
  if (delta === 0) return null;
  const announcement = `Issued ${next} of ${group.approved} ${group.itemName}`;
  return delta > 0
    ? {
        type: "ITEM_ISSUE",
        unitIds: group.issuableIds.slice(0, delta),
        announcement,
      }
    : {
        type: "ITEM_UNDO_ISSUE",
        unitIds: group.issuedIds.slice(0, -delta),
        announcement,
      };
};

/**
 * The lowest quantity a decrease can reach. Issued units are never droppable —
 * an issued wristband is on someone's wrist — and approved units come back
 * only via revoke, which needs `item.approve`; without it they hold the floor
 * too. The stepper's minimum and the planner's clamp share this one formula.
 */
export const quantityFloor = (group: ItemGroup, canApprove: boolean): number =>
  group.assigned -
  group.removableUnsentIds.length -
  group.removablePendingIds.length -
  (canApprove ? group.issuableIds.length : 0);

/**
 * Turns "make it three" into the operations that get there.
 *
 * An increase reuses declined-then-revoked units (oldest first) before
 * assigning new ones — the server's reactivation rule, which preserves each
 * unit's identity — but only when the operator may approve items, since
 * reactivation is an approval. A decrease drops the least-committed units
 * first: unsent placeholders cancel locally, synced pending units are removed,
 * and approved units are revoked oldest-first from the same pool the issue
 * control addresses (`issuableIds`) — never below `quantityFloor`.
 */
export const planQuantityChange = (
  group: ItemGroup,
  target: number,
  options: { canApprove: boolean },
): QuantityPlan => {
  const floor = quantityFloor(group, options.canApprove);
  const safeTarget = Math.max(floor, Math.max(0, Math.trunc(target)));
  const delta = safeTarget - group.assigned;
  if (delta === 0) return { kind: "noop" };
  if (delta > 0) {
    const reactivateIds = options.canApprove
      ? group.reactivatableIds.slice(0, delta)
      : [];
    return {
      kind: "increase",
      reactivateIds,
      assignQuantity: delta - reactivateIds.length,
    };
  }

  const drop = -delta;
  const unsentIds = group.removableUnsentIds.slice(0, drop);
  const removePendingIds = group.removablePendingIds.slice(
    0,
    drop - unsentIds.length,
  );
  const revokeIds = options.canApprove
    ? group.issuableIds.slice(
        0,
        drop - unsentIds.length - removePendingIds.length,
      )
    : [];
  return { kind: "decrease", unsentIds, removePendingIds, revokeIds };
};

/** Plain-language state for a grouped row — never a raw database status. */
export const itemGroupSummary = (group: ItemGroup): string => {
  if (group.awaitingApproval > 0 && group.approved === 0) {
    return group.assigned === 1
      ? "Awaiting approval"
      : `${group.awaitingApproval} awaiting approval`;
  }
  if (group.approved === 0) return "Not approved";

  const parts: string[] = [];
  if (group.approved === 1) {
    parts.push(group.issued === 1 ? "Issued" : "Not issued");
  } else {
    parts.push(`${group.issued} of ${group.approved} issued`);
  }
  if (group.awaitingApproval > 0) {
    const n = group.awaitingApproval;
    parts.push(`${n} more ${plural(n, "awaiting", "awaiting")} approval`);
  }
  return parts.join(" · ");
};

/** Colour tone the summary line carries — the state, never decoration. */
export const itemGroupSummaryTone = (
  group: ItemGroup,
): "success" | "pendingApproval" | "neutral" => {
  if (group.awaitingApproval > 0 && group.approved === 0) {
    return "pendingApproval";
  }
  if (group.approved > 0 && group.issued === group.approved) return "success";
  return "neutral";
};

/** Spoken form: counts read as words in context, and colour is never the signal. */
export const itemGroupAccessibilityLabel = (group: ItemGroup): string =>
  `${group.itemName}, ${itemGroupSummary(group).toLowerCase()}`;
