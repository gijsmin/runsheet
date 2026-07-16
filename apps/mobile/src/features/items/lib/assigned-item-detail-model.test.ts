import { describe, expect, it } from "vitest";
import { assignedItemDetailModel } from "./assigned-item-detail-model";
import type { ItemGroup } from "./item-grouping";

const group = (patch: Partial<ItemGroup> = {}): ItemGroup => ({
  key: "item-1:d-1",
  itemId: "item-1",
  itemName: "Drink tokens",
  itemColor: null,
  eventDateId: "d-1",
  assigned: 3,
  awaitingApproval: 0,
  approved: 3,
  issued: 2,
  issuableIds: ["u-3"],
  issuedIds: ["u-2", "u-1"],
  pendingIds: [],
  unsyncedCount: 0,
  removableUnsentIds: [],
  removablePendingIds: [],
  reactivatableIds: [],
  ...patch,
});

const allPerms = { canAssign: true, canApprove: true, canIssue: true };

describe("assignedItemDetailModel", () => {
  it("mirrors the mock's normal state: steppers live, remove blocked by issued", () => {
    const model = assignedItemDetailModel(group(), allPerms, true);
    expect(model.assigned).toMatchObject({ value: 3, min: 2, max: 250 });
    expect(model.issued).toMatchObject({ value: 2, min: 0, max: 3 });
    expect(model.remove.enabled).toBe(false);
    expect(model.remove.reason).toContain("already issued");
    expect(model.assignmentCaption).toBe(
      "1 remaining to issue · issued can't exceed assigned.",
    );
  });

  it("caps issuing at acknowledged units and explains the offline gap", () => {
    const model = assignedItemDetailModel(
      group({ issued: 0, issuedIds: [], issuableIds: [], unsyncedCount: 3 }),
      allPerms,
      true,
    );
    expect(model.issued).toMatchObject({
      value: 0,
      max: 0,
      interactive: false,
    });
    expect(model.assignmentCaption).toBe(
      "Saved on this device. Issue after it updates online.",
    );
  });

  it("enables removal only at a zero quantity floor", () => {
    const removable = assignedItemDetailModel(
      group({
        issued: 0,
        issuedIds: [],
        issuableIds: ["u-1", "u-2", "u-3"],
      }),
      allPerms,
      true,
    );
    expect(removable.remove).toEqual({ enabled: true, reason: null });
  });

  it("holds approved units against a non-approver, with the approver copy", () => {
    const model = assignedItemDetailModel(
      group({ issued: 0, issuedIds: [], issuableIds: ["u-1", "u-2", "u-3"] }),
      { canAssign: true, canApprove: false, canIssue: true },
      true,
    );
    expect(model.assigned.min).toBe(3);
    expect(model.remove.enabled).toBe(false);
    expect(model.remove.reason).toBe(
      "3 approved can only be removed by someone who can approve items.",
    );
  });

  it("renders plain values for a viewer with no item permissions", () => {
    const model = assignedItemDetailModel(
      group(),
      { canAssign: false, canApprove: false, canIssue: false },
      true,
    );
    expect(model.assigned.interactive).toBe(false);
    expect(model.issued.interactive).toBe(false);
    expect(model.remove.enabled).toBe(false);
    expect(model.remove.reason).toBeNull();
  });

  it("keeps the assigned ceiling at reactivation reach without item.assign", () => {
    const model = assignedItemDetailModel(
      group({ reactivatableIds: ["u-9"] }),
      { canAssign: false, canApprove: true, canIssue: true },
      true,
    );
    expect(model.assigned.max).toBe(4);
  });

  it("freezes increases when the catalog no longer offers the item", () => {
    const model = assignedItemDetailModel(group(), allPerms, false);
    expect(model.assigned.max).toBe(3);
    expect(model.assigned).toMatchObject({ min: 2, interactive: true });
  });

  it("shows approval with actions only for synced pending units", () => {
    const pendingSynced = assignedItemDetailModel(
      group({
        assigned: 1,
        approved: 0,
        issued: 0,
        issuableIds: [],
        issuedIds: [],
        awaitingApproval: 1,
        pendingIds: ["u-1"],
        removablePendingIds: ["u-1"],
      }),
      allPerms,
      true,
    );
    expect(pendingSynced.approval).toEqual({
      visible: true,
      actionable: true,
      approveAndIssue: true,
    });
    expect(pendingSynced.remove.enabled).toBe(true);

    const pendingUnsent = assignedItemDetailModel(
      group({
        assigned: 1,
        approved: 0,
        issued: 0,
        issuableIds: [],
        issuedIds: [],
        awaitingApproval: 1,
        pendingIds: [],
        unsyncedCount: 1,
        removableUnsentIds: ["local-1"],
      }),
      allPerms,
      true,
    );
    expect(pendingUnsent.approval).toEqual({
      visible: true,
      actionable: false,
      approveAndIssue: true,
    });
  });
});
