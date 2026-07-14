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
   * Units a quantity decrease may drop, newest first and never issued. Split
   * because a unit still awaiting its own assign has nothing on the server to
   * remove — shrinking the queued assign is the whole operation.
   */
  removableUnsentIds: readonly string[];
  removableServerIds: readonly string[];
};

const groupKey = (unit: AssignedUnit): string =>
  `${unit.itemId}:${unit.eventDateId ?? ""}`;

/** A unit assigned on the device has no server id until its assign is acked. */
const isSynced = (unit: AssignedUnit): boolean => unit.pendingOp !== "assign";

/**
 * Groups an attendee's units by (item, date). Declined and revoked units are
 * excluded — they are not an assignment any more, and showing them as "0 of 1"
 * would read as an error rather than a decision already taken.
 */
export const groupAssignedUnits = (
  units: readonly AssignedUnit[],
): readonly ItemGroup[] => {
  const groups = new Map<string, AssignedUnit[]>();
  for (const unit of units) {
    if (unit.status === "DECLINED" || unit.status === "REVOKED") continue;
    const key = groupKey(unit);
    const existing = groups.get(key);
    if (existing) existing.push(unit);
    else groups.set(key, [unit]);
  }

  return [...groups.entries()].map(([key, rows]) => {
    // Oldest first, so "issue two of five" always picks the same two — a stable
    // order is the difference between a retry and a divergence.
    const ordered = [...rows].sort((a, b) =>
      a.createdAt === b.createdAt
        ? a.id.localeCompare(b.id)
        : a.createdAt.localeCompare(b.createdAt),
    );
    const first = ordered[0];
    const approved = ordered.filter((unit) => unit.status === "APPROVED");
    const issued = approved.filter((unit) => unit.issuedAt !== null);
    const unissued = approved.filter((unit) => unit.issuedAt === null);
    // Newest first: dropping a unit should drop the most recently added one.
    const removable = [...ordered]
      .filter((unit) => unit.issuedAt === null)
      .reverse();

    return {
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
      removableServerIds: removable.filter(isSynced).map((unit) => unit.id),
    };
  });
};

export type QuantityPlan =
  | { kind: "noop" }
  | { kind: "assign"; quantity: number }
  | {
      kind: "remove";
      /** Cancel these from the queued assign — the server never saw them. */
      unsentIds: readonly string[];
      /** Ask the server to drop these. */
      serverIds: readonly string[];
    };

/**
 * Turns "make it three" into the operations that get there.
 *
 * The floor is the issued count: an issued wristband is on someone's wrist, and
 * no quantity edit may take it back. Removal prefers units that were never sent
 * — cancelling a queued assign is cheaper and safer than asking the server to
 * delete a row it may not have created yet.
 */
export const planQuantityChange = (
  group: ItemGroup,
  target: number,
): QuantityPlan => {
  const safeTarget = Math.max(group.issued, Math.max(0, Math.trunc(target)));
  const delta = safeTarget - group.assigned;
  if (delta === 0) return { kind: "noop" };
  if (delta > 0) return { kind: "assign", quantity: delta };

  const drop = -delta;
  const unsentIds = group.removableUnsentIds.slice(0, drop);
  const serverIds = group.removableServerIds.slice(0, drop - unsentIds.length);
  if (unsentIds.length + serverIds.length === 0) return { kind: "noop" };
  return { kind: "remove", unsentIds, serverIds };
};

/** Plain-language state for a grouped row — never a raw database status. */
export const itemGroupSummary = (group: ItemGroup): string => {
  if (group.awaitingApproval > 0 && group.approved === 0) {
    return group.assigned === 1
      ? "Waiting for approval"
      : `${group.awaitingApproval} waiting for approval`;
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
    parts.push(`${n} more ${plural(n, "waiting", "waiting")} for approval`);
  }
  return parts.join(" · ");
};

/** Spoken form: counts read as words in context, and colour is never the signal. */
export const itemGroupAccessibilityLabel = (group: ItemGroup): string =>
  `${group.itemName}, ${itemGroupSummary(group).toLowerCase()}`;
