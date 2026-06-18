import { describe, expect, it } from "vitest";
import {
  toggleDateTargeting,
  toggleGuestlistTargeting,
} from "./item-row-targeting";

describe("toggleDateTargeting", () => {
  it("adds a date and switches to specific-dates mode", () => {
    expect(toggleDateTargeting([], "date-a")).toEqual({
      dateRowIds: ["date-a"],
      appliesToMode: "SPECIFIC_DATES",
    });
  });

  it("appends additional dates in selection order", () => {
    expect(toggleDateTargeting(["date-a"], "date-b")).toEqual({
      dateRowIds: ["date-a", "date-b"],
      appliesToMode: "SPECIFIC_DATES",
    });
  });

  it("removes a date and reverts to not-date-specific when none remain", () => {
    expect(toggleDateTargeting(["date-a"], "date-a")).toEqual({
      dateRowIds: [],
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
  });

  it("removes one of several dates and stays specific-dates", () => {
    expect(toggleDateTargeting(["date-a", "date-b"], "date-a")).toEqual({
      dateRowIds: ["date-b"],
      appliesToMode: "SPECIFIC_DATES",
    });
  });
});

describe("toggleGuestlistTargeting", () => {
  it("adds a guestlist to the target subset", () => {
    expect(toggleGuestlistTargeting([], "guest-a")).toEqual({
      guestlistRowIds: ["guest-a"],
    });
  });

  it("appends additional guestlists in selection order", () => {
    expect(toggleGuestlistTargeting(["guest-a"], "guest-b")).toEqual({
      guestlistRowIds: ["guest-a", "guest-b"],
    });
  });

  it("removes a guestlist, leaving an empty subset (all guestlists)", () => {
    expect(toggleGuestlistTargeting(["guest-a"], "guest-a")).toEqual({
      guestlistRowIds: [],
    });
  });

  it("removes one of several guestlists and keeps the rest", () => {
    expect(toggleGuestlistTargeting(["guest-a", "guest-b"], "guest-b")).toEqual(
      {
        guestlistRowIds: ["guest-a"],
      },
    );
  });
});
