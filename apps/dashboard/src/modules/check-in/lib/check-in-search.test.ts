import { describe, expect, it } from "vitest";
import {
  DEFAULT_CHECK_IN_SEARCH,
  parseCheckInSearch,
  segmentToCheckInState,
  showingToDateScope,
} from "./check-in-search";

describe("parseCheckInSearch", () => {
  it("falls back to defaults for empty/unknown input", () => {
    expect(parseCheckInSearch({})).toEqual(DEFAULT_CHECK_IN_SEARCH);
    expect(parseCheckInSearch({ segment: "nope", showing: "x" })).toMatchObject(
      { segment: "all", showing: "everyone" },
    );
  });

  it("reads valid params", () => {
    expect(
      parseCheckInSearch({
        date: "d1",
        q: "ana",
        segment: "checked-in",
        showing: "attending",
        guestlist: "g1",
        selected: "a1",
      }),
    ).toEqual({
      date: "d1",
      q: "ana",
      segment: "checked-in",
      showing: "attending",
      guestlist: "g1",
      selected: "a1",
    });
  });
});

describe("segmentToCheckInState", () => {
  it("maps the UI segment to the server filter", () => {
    expect(segmentToCheckInState("all")).toBeNull();
    expect(segmentToCheckInState("not-in")).toBe("NOT_CHECKED_IN");
    expect(segmentToCheckInState("checked-in")).toBe("CHECKED_IN");
    expect(segmentToCheckInState("issues")).toBe("ISSUES");
  });
});

describe("showingToDateScope", () => {
  it("maps the Showing chip to the server date scope", () => {
    expect(showingToDateScope("everyone")).toBe("EVERYONE");
    expect(showingToDateScope("attending")).toBe("ATTENDING");
    expect(showingToDateScope("not-attending")).toBe("NOT_ATTENDING");
  });
});
