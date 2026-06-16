import { describe, expect, it } from "vitest";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import type {
  AssignedItemAllocation,
  AssignedItemGroup,
} from "@/modules/attendees/lib/attendee-detail-items";
import { mergeAssignableItemRows } from "./detail-item-assignment";

const SAT: EventDateOption = {
  id: "ed_sat",
  label: "SAT 20 Jun",
  weekday: "SAT",
  dayLabel: "20 Jun",
};
const SUN: EventDateOption = {
  id: "ed_sun",
  label: "SUN 21 Jun",
  weekday: "SUN",
  dayLabel: "21 Jun",
};

const dateItem = (
  id: string,
  dates: EventDateOption[],
): AssignableItemOption => ({
  id,
  name: id,
  category: null,
  icon: null,
  color: null,
  supportsDates: true,
  dates,
});

const allocation = (
  itemId: string,
  eventDateId: string | null,
  records: Array<["PENDING" | "APPROVED", string]>,
): AssignedItemAllocation => {
  const recs = records.map(([status, id]) => ({ id, status }));
  const approvedCount = recs.filter((r) => r.status === "APPROVED").length;
  return {
    allocationKey: `${itemId}::${eventDateId ?? "no-date"}`,
    eventDateId,
    eventDateLabel: eventDateId,
    eventDateStartsAt: eventDateId ? "2026-06-20T00:00:00.000Z" : null,
    eventDateIsShowDay: false,
    count: recs.length,
    approvedCount,
    pendingCount: recs.length - approvedCount,
    records: recs,
  };
};

const group = (
  itemId: string,
  allocations: AssignedItemAllocation[],
): AssignedItemGroup => {
  const approvedCount = allocations.reduce((s, a) => s + a.approvedCount, 0);
  const pendingCount = allocations.reduce((s, a) => s + a.pendingCount, 0);
  return {
    groupKey: itemId,
    itemId,
    name: itemId,
    category: null,
    icon: null,
    color: null,
    totalCount: approvedCount + pendingCount,
    approvedCount,
    pendingCount,
    status: pendingCount > 0 ? "pending" : "approved",
    allocations,
  };
};

describe("mergeAssignableItemRows", () => {
  it("keeps eligible items and synthesizes rows for assigned items missing from the catalog", () => {
    const eligible = [dateItem("band", [SAT, SUN])];
    const groups = [
      group("band", [allocation("band", "ed_sat", [["APPROVED", "b1"]])]),
      // Assigned but NOT eligible (e.g. read-only viewer with the item query paused).
      group("vip", [allocation("vip", null, [["APPROVED", "v1"]])]),
      group("gift", [allocation("gift", "ed_sun", [["PENDING", "g1"]])]),
    ];
    const rows = mergeAssignableItemRows(eligible, groups);

    const vip = rows.find((r) => r.id === "vip");
    expect(vip).toMatchObject({ supportsDates: false, dates: [] });
    const gift = rows.find((r) => r.id === "gift");
    expect(gift?.supportsDates).toBe(true);
    expect(gift?.dates.map((d) => d.id)).toEqual(["ed_sun"]);
    // The eligible item is not duplicated.
    expect(rows.filter((r) => r.id === "band")).toHaveLength(1);
  });
});
