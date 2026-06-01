import { describe, expect, it } from "vitest";
import {
  assignmentFlagsFromScope,
  dateInputFromScope,
  dateScopeFromItem,
  effectivePerDateRows,
  guestlistInputFromScope,
  guestlistScopeFromItem,
  scopeFromAssignmentFlags,
} from "@/modules/items/lib/item-rule-form";

describe("assignmentFlagsFromScope / scopeFromAssignmentFlags", () => {
  it("round-trips ATTENDEES", () => {
    expect(assignmentFlagsFromScope("ATTENDEES")).toEqual({
      attendees: true,
      orders: false,
    });
    expect(
      scopeFromAssignmentFlags({ attendees: true, orders: false }),
    ).toEqual("ATTENDEES");
  });

  it("round-trips ORDERS", () => {
    expect(assignmentFlagsFromScope("ORDERS")).toEqual({
      attendees: false,
      orders: true,
    });
    expect(
      scopeFromAssignmentFlags({ attendees: false, orders: true }),
    ).toEqual("ORDERS");
  });

  it("round-trips ATTENDEES_AND_ORDERS", () => {
    expect(assignmentFlagsFromScope("ATTENDEES_AND_ORDERS")).toEqual({
      attendees: true,
      orders: true,
    });
    expect(scopeFromAssignmentFlags({ attendees: true, orders: true })).toEqual(
      "ATTENDEES_AND_ORDERS",
    );
  });

  it("round-trips OPERATIONAL (neither flag)", () => {
    expect(assignmentFlagsFromScope("OPERATIONAL")).toEqual({
      attendees: false,
      orders: false,
    });
    expect(
      scopeFromAssignmentFlags({ attendees: false, orders: false }),
    ).toEqual("OPERATIONAL");
  });
});

describe("dateScopeFromItem", () => {
  it("returns 'all' for an empty dates array", () => {
    expect(dateScopeFromItem([])).toEqual({
      scope: "all",
      selectedDateIds: [],
    });
  });

  it("returns 'selected' with the populated ids", () => {
    expect(dateScopeFromItem([{ id: "d1" }, { id: "d2" }])).toEqual({
      scope: "selected",
      selectedDateIds: ["d1", "d2"],
    });
  });
});

describe("guestlistScopeFromItem", () => {
  it("returns 'all' for an empty targets array", () => {
    expect(guestlistScopeFromItem([])).toEqual({
      scope: "all",
      selectedGuestlistIds: [],
    });
  });

  it("returns 'selected' with the populated ids", () => {
    expect(guestlistScopeFromItem([{ id: "g1" }, { id: "g2" }])).toEqual({
      scope: "selected",
      selectedGuestlistIds: ["g1", "g2"],
    });
  });
});

describe("dateInputFromScope", () => {
  it("emits [] + NOT_DATE_SPECIFIC for 'all'", () => {
    expect(dateInputFromScope("all", ["d1"])).toEqual({
      eventDateIds: [],
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
  });

  it("emits the selected ids + SPECIFIC_DATES for 'selected'", () => {
    expect(dateInputFromScope("selected", ["d1", "d2"])).toEqual({
      eventDateIds: ["d1", "d2"],
      appliesToMode: "SPECIFIC_DATES",
    });
  });

  it("copies the array (no shared reference)", () => {
    const input = ["d1"];
    const result = dateInputFromScope("selected", input);
    expect(result.eventDateIds).not.toBe(input);
  });
});

describe("guestlistInputFromScope", () => {
  it("emits [] when the item is not assignable to attendees", () => {
    expect(guestlistInputFromScope("selected", ["g1"], false)).toEqual({
      guestlistIds: [],
    });
    expect(guestlistInputFromScope("all", [], false)).toEqual({
      guestlistIds: [],
    });
  });

  it("emits [] for 'all' when attendees are assignable", () => {
    expect(guestlistInputFromScope("all", [], true)).toEqual({
      guestlistIds: [],
    });
  });

  it("emits the selected ids for 'selected' when attendees are assignable", () => {
    expect(guestlistInputFromScope("selected", ["g1", "g2"], true)).toEqual({
      guestlistIds: ["g1", "g2"],
    });
  });

  it("copies the array (no shared reference)", () => {
    const input = ["g1"];
    const result = guestlistInputFromScope("selected", input, true);
    expect(result.guestlistIds).not.toBe(input);
  });
});

describe("effectivePerDateRows", () => {
  const eventDates = [
    { id: "d1", weekday: "FRI", date: "21 Jun" },
    { id: "d2", weekday: "SAT", date: "22 Jun" },
    { id: "d3", weekday: "SUN", date: "23 Jun" },
  ];

  it("returns every event date in order when dateScope='all'", () => {
    expect(
      effectivePerDateRows({
        dateScope: "all",
        selectedDateIds: [],
        eventDates,
        perDateLimits: [],
      }),
    ).toEqual([
      { eventDateId: "d1", weekday: "FRI", date: "21 Jun", inputValue: "" },
      { eventDateId: "d2", weekday: "SAT", date: "22 Jun", inputValue: "" },
      { eventDateId: "d3", weekday: "SUN", date: "23 Jun", inputValue: "" },
    ]);
  });

  it("returns only the selected dates in event order when dateScope='selected'", () => {
    expect(
      effectivePerDateRows({
        dateScope: "selected",
        selectedDateIds: ["d3", "d1"],
        eventDates,
        perDateLimits: [],
      }).map((row) => row.eventDateId),
    ).toEqual(["d1", "d3"]);
  });

  it("returns no rows when 'selected' but the set is empty", () => {
    expect(
      effectivePerDateRows({
        dateScope: "selected",
        selectedDateIds: [],
        eventDates,
        perDateLimits: [],
      }),
    ).toEqual([]);
  });

  it("renders positive limits as decimal strings", () => {
    expect(
      effectivePerDateRows({
        dateScope: "all",
        selectedDateIds: [],
        eventDates,
        perDateLimits: [
          { eventDateId: "d1", limit: 5 },
          { eventDateId: "d2", limit: 75 },
        ],
      }).map((row) => row.inputValue),
    ).toEqual(["5", "75", ""]);
  });

  it("treats zero / negative limits as blank inputs", () => {
    expect(
      effectivePerDateRows({
        dateScope: "all",
        selectedDateIds: [],
        eventDates,
        perDateLimits: [
          { eventDateId: "d1", limit: 0 },
          { eventDateId: "d2", limit: -3 },
        ],
      }).map((row) => row.inputValue),
    ).toEqual(["", "", ""]);
  });

  it("keeps input order stable while perDateLimits is reordered", () => {
    const a = effectivePerDateRows({
      dateScope: "all",
      selectedDateIds: [],
      eventDates,
      perDateLimits: [
        { eventDateId: "d2", limit: 3 },
        { eventDateId: "d1", limit: 5 },
      ],
    });
    const b = effectivePerDateRows({
      dateScope: "all",
      selectedDateIds: [],
      eventDates,
      perDateLimits: [
        { eventDateId: "d1", limit: 5 },
        { eventDateId: "d2", limit: 3 },
      ],
    });
    expect(a.map((row) => row.eventDateId)).toEqual(
      b.map((row) => row.eventDateId),
    );
  });
});
