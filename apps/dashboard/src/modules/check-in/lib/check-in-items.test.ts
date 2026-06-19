import { describe, expect, it } from "vitest";
import type { DetailItemSource } from "@/modules/attendees/lib/attendee-detail-items";
import { buildCheckInItems } from "./check-in-items";

const copy = (
  id: string,
  itemId: string,
  name: string,
  dateId: string | null,
  issued: boolean,
): DetailItemSource => ({
  id,
  status: "APPROVED",
  item: { id: itemId, name },
  eventDate: dateId
    ? { id: dateId, startsAt: dateId === "d1" ? "2026-06-19" : "2026-06-20" }
    : null,
  issuedAt: issued ? "2026-06-19T08:00:00Z" : null,
});

const records: DetailItemSource[] = [
  copy("c1", "i1", "Wristband", null, true),
  copy("c2", "i2", "Meal", "d1", true),
  copy("c3", "i2", "Meal", "d1", false),
  copy("c4", "i2", "Meal", "d2", false),
];

const byItem = (rows: ReturnType<typeof buildCheckInItems>["rows"]) =>
  new Map(rows.map((row) => [row.itemId, row]));

describe("buildCheckInItems", () => {
  it("scopes to the active date and summarises other-date copies", () => {
    const view = buildCheckInItems(records, {
      activeDateId: "d1",
      single: false,
    });
    const rows = byItem(view.rows);

    expect(rows.get("i1")).toMatchObject({
      assigned: 1,
      issued: 1,
      issuable: 0,
      scope: "event-level",
    });
    expect(rows.get("i2")).toMatchObject({
      assigned: 2,
      issued: 1,
      issuable: 1,
      scope: "active-date",
      issuableRecordIds: ["c3"],
    });
    // The day-2 Meal copy is out of the active-date scope.
    expect(view.otherDateCount).toBe(1);
    expect(view.issuableTotal).toBe(1);
    expect(view.issuableRecordIds).toEqual(["c3"]);
  });

  it("includes every copy for single-date events", () => {
    const view = buildCheckInItems(records, {
      activeDateId: null,
      single: true,
    });
    expect(view.otherDateCount).toBe(0);
    expect(byItem(view.rows).get("i2")).toMatchObject({
      assigned: 3,
      issued: 1,
      issuable: 2,
    });
    expect(view.issuableTotal).toBe(2);
  });
});
