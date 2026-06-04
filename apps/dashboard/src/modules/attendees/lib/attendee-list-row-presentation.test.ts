import { describe, expect, it } from "vitest";
import { getAttendeeRowItemBadges } from "./attendee-list-row-presentation";

describe("getAttendeeRowItemBadges", () => {
  it("groups duplicate assigned items and reports overflow chips", () => {
    const result = getAttendeeRowItemBadges(
      [
        assignedItem("assigned_1", "item_vip", "VIP credential"),
        assignedItem("assigned_2", "item_parking", "Parking"),
        assignedItem("assigned_3", "item_vip", "VIP credential"),
        assignedItem("assigned_4", "item_meal", "Meal"),
      ],
      2,
    );

    expect(result.badges).toEqual([
      {
        color: "#7257ff",
        count: 2,
        key: "item_vip",
        label: "VIP credential",
      },
      {
        color: "#7257ff",
        count: 1,
        key: "item_parking",
        label: "Parking",
      },
    ]);
    expect(result.overflowCount).toBe(1);
  });

  it("counts only approved items as glance chips (skips pending/declined/revoked)", () => {
    const result = getAttendeeRowItemBadges(
      [
        assignedItem("a1", "item_vip", "VIP credential"),
        assignedItem("a2", "item_vip", "VIP credential", "PENDING"),
        assignedItem("a3", "item_meal", "Meal", "DECLINED"),
        assignedItem("a4", "item_parking", "Parking", "REVOKED"),
      ],
      5,
    );

    expect(result.badges).toEqual([
      { color: "#7257ff", count: 1, key: "item_vip", label: "VIP credential" },
    ]);
    expect(result.overflowCount).toBe(0);
  });
});

const assignedItem = (
  id: string,
  itemId: string,
  name: string,
  status = "APPROVED",
) => ({
  id,
  status,
  item: {
    id: itemId,
    name,
    category: null,
    color: "#7257ff",
    icon: null,
  },
});
