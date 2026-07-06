import type { AttendeeCustomFieldValueData } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import type { BriefingAssignedItem, BriefingData } from "./briefing-data";
import { resolveBriefingVariable } from "./resolve-variables";

const data = (
  over: {
    customFieldValues?: Map<string, AttendeeCustomFieldValueData>;
    assignedItems?: BriefingAssignedItem[];
    eventDates?: BriefingData["eventDates"];
  } = {},
): BriefingData => ({
  attendee: {
    name: "Ada Lovelace",
    email: "ada@example.com",
    status: "approved",
    source: "internal",
  } as unknown as BriefingData["attendee"],
  guestlist: {
    id: "gl-1",
    name: "Crew",
  } as unknown as BriefingData["guestlist"],
  event: {
    name: "Launch Night",
    timezone: "Europe/Amsterdam",
  } as unknown as BriefingData["event"],
  customFieldValues: over.customFieldValues ?? new Map(),
  customFields: [],
  assignedItems: over.assignedItems ?? [],
  eventDates: over.eventDates ?? [],
});

describe("resolveBriefingVariable", () => {
  it("resolves mapped attendee/event/guestlist variables", () => {
    const d = data();
    expect(resolveBriefingVariable({ scope: "event", key: "name" }, d)).toBe(
      "Launch Night",
    );
    expect(
      resolveBriefingVariable({ scope: "guestlist", key: "name" }, d),
    ).toBe("Crew");
    expect(
      resolveBriefingVariable({ scope: "attendee", key: "fullName" }, d),
    ).toBe("Ada Lovelace");
    expect(
      resolveBriefingVariable({ scope: "attendee", key: "firstName" }, d),
    ).toBe("Ada");
    expect(
      resolveBriefingVariable({ scope: "attendee", key: "lastName" }, d),
    ).toBe("Lovelace");
    expect(
      resolveBriefingVariable({ scope: "attendee", key: "email" }, d),
    ).toBe("ada@example.com");
  });

  it("resolves attendee custom fields (string, array, number) and missing → empty", () => {
    const d = data({
      customFieldValues: new Map<string, AttendeeCustomFieldValueData>([
        ["cf-1", "VIP"],
        ["cf-2", ["a", "b"]],
        ["cf-3", 3],
      ]),
    });
    const v = (key: string) =>
      resolveBriefingVariable({ scope: "attendee.customField", key }, d);
    expect(v("cf-1")).toBe("VIP");
    expect(v("cf-2")).toBe("a, b");
    expect(v("cf-3")).toBe("3");
    expect(v("missing")).toBe("");
  });

  const assignedItems = (): BriefingAssignedItem[] => [
    {
      itemId: "i1",
      itemName: "Token",
      note: null,
      category: "credential",
      status: "approved",
      eventDateId: null,
    },
    {
      itemId: "i2",
      itemName: "Pass",
      note: null,
      category: null,
      status: "approved",
      eventDateId: null,
    },
  ];

  it("resolves assignedItems.count", () => {
    const d = data({
      assignedItems: assignedItems(),
    });
    expect(
      resolveBriefingVariable({ scope: "assignedItems", key: "count" }, d),
    ).toBe("2");
  });

  it("resolves assignedItems.list from assigned item names", () => {
    expect(
      resolveBriefingVariable(
        { scope: "assignedItems", key: "list" },
        data({ assignedItems: assignedItems() }),
      ),
    ).toBe("Token, Pass");
  });

  it("groups assignedItems.list by event date with quantities", () => {
    const saturday = "date-sat";
    const sunday = "date-sun";
    expect(
      resolveBriefingVariable(
        { scope: "assignedItems", key: "list" },
        data({
          eventDates: [
            {
              id: saturday,
              startsAt: new Date("2026-05-16T10:00:00.000Z"),
              endsAt: new Date("2026-05-16T21:30:00.000Z"),
              isShowDay: true,
            },
            {
              id: sunday,
              startsAt: new Date("2026-05-17T10:00:00.000Z"),
              endsAt: new Date("2026-05-17T21:30:00.000Z"),
              isShowDay: true,
            },
          ],
          assignedItems: [
            {
              itemId: "meal",
              itemName: "Crew meal",
              note: null,
              category: "voucher",
              status: "approved",
              eventDateId: saturday,
            },
            {
              itemId: "vip",
              itemName: "VIP Wristband",
              note: null,
              category: "access",
              status: "approved",
              eventDateId: sunday,
            },
            {
              itemId: "parking",
              itemName: "Parking pass",
              note: null,
              category: "logistics",
              status: "approved",
              eventDateId: sunday,
            },
            {
              itemId: "drink",
              itemName: "Drink tokens",
              note: null,
              category: "voucher",
              status: "approved",
              eventDateId: null,
            },
            {
              itemId: "drink",
              itemName: "Drink tokens",
              note: null,
              category: "voucher",
              status: "approved",
              eventDateId: null,
            },
          ],
        }),
      ),
    ).toBe(
      [
        "Saturday 16 May",
        "1 × Crew meal",
        "",
        "Sunday 17 May",
        "1 × VIP Wristband",
        "1 × Parking pass",
        "",
        "All event days",
        "2 × Drink tokens",
      ].join("\n"),
    );
  });

  it("returns empty string for off-catalog variables", () => {
    expect(
      resolveBriefingVariable({ scope: "event", key: "secret" }, data()),
    ).toBe("");
    // `order.*` is not allowed for briefing_page.
    expect(
      resolveBriefingVariable({ scope: "order", key: "total" }, data()),
    ).toBe("");
  });

  it("returns empty string for catalog-allowed-but-unmapped variables (graceful)", () => {
    // Allowed for briefing_page but no live data source yet → "".
    expect(
      resolveBriefingVariable({ scope: "event", key: "date" }, data()),
    ).toBe("");
    expect(
      resolveBriefingVariable({ scope: "guestlist", key: "callTime" }, data()),
    ).toBe("");
  });
});
