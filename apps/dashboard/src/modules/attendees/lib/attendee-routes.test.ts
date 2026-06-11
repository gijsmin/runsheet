import { describe, expect, it } from "vitest";
import {
  ALL_GUESTLISTS_SLUG,
  type AttendeeDetailTab,
  getAttendeeDetailTabSegment,
  normalizeGuestlistSlug,
  parseAttendeeDetailTab,
} from "./attendee-routes";

describe("normalizeGuestlistSlug", () => {
  it("normalizes a missing guestlist segment to the all scope", () => {
    expect(normalizeGuestlistSlug(undefined)).toBe(ALL_GUESTLISTS_SLUG);
  });

  it("keeps a real guestlist slug", () => {
    expect(normalizeGuestlistSlug("crew")).toBe("crew");
  });
});

describe("parseAttendeeDetailTab", () => {
  it("defaults a missing segment to overview", () => {
    expect(parseAttendeeDetailTab(undefined)).toBe("overview");
  });

  it("maps the supported segments to tabs", () => {
    expect(parseAttendeeDetailTab("items")).toBe("items");
    expect(parseAttendeeDetailTab("notes")).toBe("notes");
    // `activity` is the URL segment for the History tab.
    expect(parseAttendeeDetailTab("activity")).toBe("history");
  });

  it("falls back to overview for an unknown segment", () => {
    expect(parseAttendeeDetailTab("related")).toBe("overview");
    expect(parseAttendeeDetailTab("history")).toBe("overview");
  });
});

describe("getAttendeeDetailTabSegment", () => {
  it("omits the segment for overview", () => {
    expect(getAttendeeDetailTabSegment("overview")).toBeUndefined();
  });

  it("maps history to the activity segment", () => {
    expect(getAttendeeDetailTabSegment("history")).toBe("activity");
  });

  it("round-trips every tab through its segment", () => {
    const tabs: AttendeeDetailTab[] = ["overview", "items", "notes", "history"];
    for (const tab of tabs) {
      expect(parseAttendeeDetailTab(getAttendeeDetailTabSegment(tab))).toBe(
        tab,
      );
    }
  });
});
