import { describe, expect, it } from "vitest";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import { planDirtyRowMerge } from "./merge";

const node = (overrides: Partial<SyncAttendeeNode> = {}): SyncAttendeeNode => ({
  id: "srv-1",
  version: 7,
  deletedAt: null,
  displayNumber: 1,
  displayId: "VIP-1",
  name: "Server Name",
  email: "server@example.com",
  status: "APPROVED",
  source: "INTERNAL",
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: "2026-07-02T00:00:00.000Z",
  guestlist: { id: "gl-1" },
  eventDates: [{ id: "d-1" }],
  customFieldValues: [],
  assignedItems: [],
  checkIns: [],
  ...overrides,
});

const localRow = {
  name: "Local Name",
  email: "local@example.com",
  guestlistId: "gl-1",
  eventDateIds: ["d-1"],
};

describe("planDirtyRowMerge", () => {
  it("rebases when the server did not move the locally-touched fields", () => {
    // Baseline name == server name: only the local side changed it.
    const plan = planDirtyRowMerge({
      node: node({ name: "Server Name" }),
      baseline: { baseVersion: 5, fields: { name: "Server Name" } },
      localPatch: { name: "Local Name" },
      localRow,
    });
    expect(plan.action).toBe("rebase");
    if (plan.action !== "rebase") throw new Error("expected rebase");
    // A concurrent check-in bumped 5 → 7; the queued edit follows.
    expect(plan.newBaseVersion).toBe(7);
  });

  it("keeps local without conflict when both sides agree on the new value", () => {
    const plan = planDirtyRowMerge({
      node: node({ name: "Local Name" }),
      baseline: { baseVersion: 5, fields: { name: "Old Name" } },
      localPatch: { name: "Local Name" },
      localRow,
    });
    expect(plan.action).toBe("rebase");
  });

  it("conflicts when the same field changed on both sides", () => {
    const plan = planDirtyRowMerge({
      node: node({ name: "Server Rename" }),
      baseline: { baseVersion: 5, fields: { name: "Old Name" } },
      localPatch: { name: "Local Rename" },
      localRow,
    });
    expect(plan.action).toBe("conflict");
    if (plan.action !== "conflict") throw new Error("expected conflict");
    expect(plan.conflictFields).toEqual(["name"]);
    expect(plan.serverSnapshot).toEqual({ name: "Server Rename" });
    expect(plan.localSnapshot).toEqual({ name: "Local Rename" });
  });

  it("does not conflict on untouched fields even when the server changed them", () => {
    const plan = planDirtyRowMerge({
      node: node({ name: "Old Name", email: "changed@example.com" }),
      baseline: { baseVersion: 5, fields: { name: "Old Name" } },
      localPatch: { name: "Local Name" },
      localRow,
    });
    expect(plan.action).toBe("rebase");
    if (plan.action !== "rebase") throw new Error("expected rebase");
    expect(plan.serverFields.email).toBe("changed@example.com");
  });

  it("compares event dates as sets and custom field values by id", () => {
    const orderOnly = planDirtyRowMerge({
      node: node({ eventDates: [{ id: "d-2" }, { id: "d-1" }] }),
      baseline: {
        baseVersion: 5,
        fields: { eventDateIds: ["d-1", "d-2"] },
      },
      localPatch: { eventDateIds: ["d-2", "d-1"] },
      localRow,
    });
    expect(orderOnly.action).toBe("rebase");

    const valueConflict = planDirtyRowMerge({
      node: node({
        customFieldValues: [{ customField: { id: "cf-1" }, value: "server" }],
      }),
      baseline: {
        baseVersion: 5,
        fields: {
          customFieldValues: [{ customFieldId: "cf-1", value: "old" }],
        },
      },
      localPatch: {
        customFieldValues: [{ customFieldId: "cf-1", value: "local" }],
      },
      localRow,
    });
    expect(valueConflict.action).toBe("conflict");
  });

  it("rebases rows whose only pending work has no baseline (check-ins)", () => {
    const plan = planDirtyRowMerge({
      node: node(),
      baseline: null,
      localPatch: {},
      localRow,
    });
    expect(plan.action).toBe("rebase");
  });
});
