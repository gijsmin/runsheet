import { describe, expect, it } from "vitest";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import { planAllocationsSave } from "@/modules/attendees/lib/attendee-detail-item-edit";
import type {
  AssignedItemAllocation,
  AssignedItemGroup,
} from "@/modules/attendees/lib/attendee-detail-items";
import {
  buildDetailBaseline,
  buildDraftNoDateAllocation,
  cellStatus,
  detailCellSource,
  mergeAssignableItemRows,
  planMatrixSave,
} from "./detail-item-assignment";
import { cellKey, DEFAULT_COLUMN_KEY } from "./item-assignment-table";

/* ----------------------------------------------------------------- Fixtures */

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

const eventItem = (id: string): AssignableItemOption => ({
  id,
  name: id,
  category: null,
  icon: null,
  color: null,
  supportsDates: false,
  dates: [],
});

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

const planFor = (plans: ReturnType<typeof planMatrixSave>, itemId: string) =>
  plans.find((plan) => plan.group.itemId === itemId);

/* ------------------------------------------------------------------- cellStatus */

describe("cellStatus", () => {
  it("classifies each bucket from approved/pending counts", () => {
    expect(cellStatus(undefined)).toBe("none");
    expect(cellStatus({ approvedCount: 0, pendingCount: 0 })).toBe("none");
    expect(cellStatus({ approvedCount: 3, pendingCount: 0 })).toBe(
      "all-approved",
    );
    expect(cellStatus({ approvedCount: 0, pendingCount: 2 })).toBe(
      "all-pending",
    );
    expect(cellStatus({ approvedCount: 2, pendingCount: 1 })).toBe("mixed");
  });
});

/* --------------------------------------------------------- mergeAssignableItemRows */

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

/* -------------------------------------------------------------- buildDetailBaseline */

describe("buildDetailBaseline", () => {
  it("keys the EVENT column by the not-date-specific allocation and dates by id", () => {
    const groups = [
      group("vip", [allocation("vip", null, [["APPROVED", "v1"]])]),
      group("band", [
        allocation("band", "ed_sat", [
          ["APPROVED", "b1"],
          ["PENDING", "b2"],
        ]),
      ]),
    ];
    const { baselineByCell, statusByCell } = buildDetailBaseline(groups);

    expect(baselineByCell.get(cellKey("vip", DEFAULT_COLUMN_KEY))).toBe(1);
    expect(statusByCell.get(cellKey("vip", DEFAULT_COLUMN_KEY))).toBe(
      "all-approved",
    );
    expect(baselineByCell.get(cellKey("band", "ed_sat"))).toBe(2);
    expect(statusByCell.get(cellKey("band", "ed_sat"))).toBe("mixed");
  });
});

/* -------------------------------------------------------------- detailCellSource */

describe("detailCellSource", () => {
  const baseline = buildDetailBaseline([
    group("band", [allocation("band", "ed_sat", [["APPROVED", "b1"]])]),
  ]);

  it("overlays the staged value but keeps the live (baseline) status", () => {
    const source = detailCellSource(
      baseline,
      new Map([[cellKey("band", "ed_sat"), 4]]),
    );
    expect(source("band", "ed_sat")).toEqual({
      value: 4,
      status: "all-approved",
    });
  });

  it("falls back to the baseline value + none status for unstaged/empty cells", () => {
    const source = detailCellSource(baseline, new Map());
    expect(source("band", "ed_sat")).toEqual({
      value: 1,
      status: "all-approved",
    });
    expect(source("band", "ed_sun")).toEqual({ value: 0, status: "none" });
  });
});

/* ----------------------------------------------------- buildDraftNoDateAllocation */

describe("buildDraftNoDateAllocation", () => {
  it("matches the grouper's no-date allocation key and is empty", () => {
    expect(buildDraftNoDateAllocation("vip")).toEqual({
      allocationKey: "vip::no-date",
      eventDateId: null,
      eventDateLabel: null,
      eventDateStartsAt: null,
      eventDateIsShowDay: false,
      count: 0,
      approvedCount: 0,
      pendingCount: 0,
      records: [],
    });
  });
});

/* -------------------------------------------------------------------- planMatrixSave */

describe("planMatrixSave", () => {
  const itemsById = new Map<string, AssignableItemOption>([
    ["band", dateItem("band", [SAT, SUN])],
    ["vip", eventItem("vip")],
  ]);
  const eventDateOptionsById = new Map<string, EventDateOption>([
    ["ed_sat", SAT],
    ["ed_sun", SUN],
  ]);

  it("groups changed cells by item; unchanged items produce no plan", () => {
    const plans = planMatrixSave({
      staged: new Map([[cellKey("band", "ed_sat"), 3]]),
      groups: [
        group("band", [
          allocation("band", "ed_sat", [
            ["APPROVED", "b1"],
            ["APPROVED", "b2"],
          ]),
        ]),
        group("vip", [allocation("vip", null, [["APPROVED", "v1"]])]),
      ],
      itemsById,
      eventDateOptionsById,
    });
    expect(plans).toHaveLength(1);
    expect(plans[0]?.group.itemId).toBe("band");
  });

  it("injects draft allocations for a new date, the EVENT column, and a brand-new item", () => {
    const plans = planMatrixSave({
      staged: new Map([
        [cellKey("band", "ed_sat"), 3], // existing allocation
        [cellKey("band", "ed_sun"), 1], // new date → draft
        [cellKey("vip", DEFAULT_COLUMN_KEY), 2], // brand-new no-date item → draft
      ]),
      groups: [
        group("band", [
          allocation("band", "ed_sat", [
            ["APPROVED", "b1"],
            ["APPROVED", "b2"],
          ]),
        ]),
      ],
      itemsById,
      eventDateOptionsById,
    });

    const band = planFor(plans, "band");
    expect(band?.group.allocations.map((a) => a.allocationKey)).toEqual([
      "band::ed_sat",
      "band::ed_sun",
    ]);
    expect([...(band?.desiredByKey ?? [])]).toEqual([
      ["band::ed_sat", 3],
      ["band::ed_sun", 1],
    ]);

    const vip = planFor(plans, "vip");
    // Synthesized empty group + a no-date draft so the planner can assign it.
    expect(vip?.group.allocations.map((a) => a.allocationKey)).toEqual([
      "vip::no-date",
    ]);
    expect(vip?.desiredByKey.get("vip::no-date")).toBe(2);
  });

  it("feeds each plan into the real planAllocationsSave (PENDING when canApprove is off)", () => {
    const plans = planMatrixSave({
      staged: new Map([
        [cellKey("band", "ed_sat"), 3], // 2 → 3: add 1
        [cellKey("band", "ed_sun"), 1], // 0 → 1: add 1 (new date)
        [cellKey("vip", DEFAULT_COLUMN_KEY), 2], // 0 → 2: add 2 (new item, no date)
      ]),
      groups: [
        group("band", [
          allocation("band", "ed_sat", [
            ["APPROVED", "b1"],
            ["APPROVED", "b2"],
          ]),
        ]),
      ],
      itemsById,
      eventDateOptionsById,
    });

    const bandSave = planAllocationsSave(
      planFor(plans, "band")!.group,
      planFor(plans, "band")!.desiredByKey,
      { canApprove: false },
    );
    expect(bandSave.toRemove).toEqual([]);
    expect(bandSave.toAssign).toEqual([
      { itemId: "band", eventDateId: "ed_sat", quantity: 1, status: "PENDING" },
      { itemId: "band", eventDateId: "ed_sun", quantity: 1, status: "PENDING" },
    ]);

    const vipSave = planAllocationsSave(
      planFor(plans, "vip")!.group,
      planFor(plans, "vip")!.desiredByKey,
      { canApprove: false },
    );
    // EVENT column → eventDateId null (the runner omits it from the mutation).
    expect(vipSave.toAssign).toEqual([
      { itemId: "vip", eventDateId: null, quantity: 2, status: "PENDING" },
    ]);
  });

  it("removes copies when a cell is staged down to zero", () => {
    const plans = planMatrixSave({
      staged: new Map([[cellKey("band", "ed_sat"), 0]]),
      groups: [
        group("band", [
          allocation("band", "ed_sat", [
            ["APPROVED", "b1"],
            ["PENDING", "b2"],
          ]),
        ]),
      ],
      itemsById,
      eventDateOptionsById,
    });
    const save = planAllocationsSave(
      planFor(plans, "band")!.group,
      planFor(plans, "band")!.desiredByKey,
      { canApprove: false },
    );
    expect(save.toAssign).toEqual([]);
    expect(save.toRemove.map((r) => r.id).sort()).toEqual(["b1", "b2"]);
  });

  it("creates APPROVED copies for a new allocation when canApprove is on", () => {
    const plans = planMatrixSave({
      staged: new Map([[cellKey("vip", DEFAULT_COLUMN_KEY), 2]]),
      groups: [],
      itemsById,
      eventDateOptionsById,
    });
    const save = planAllocationsSave(
      planFor(plans, "vip")!.group,
      planFor(plans, "vip")!.desiredByKey,
      { canApprove: true },
    );
    expect(save.toAssign).toEqual([
      { itemId: "vip", eventDateId: null, quantity: 2, status: "APPROVED" },
    ]);
  });
});
