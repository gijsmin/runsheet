import { describe, expect, it } from "vitest";
import {
  ALL_GUESTLISTS_SLUG,
  type AttendeeDrawerTab,
  CREATE_DRAWER_SEGMENT,
  parseAttendeeRoute,
} from "./parse-attendee-route";

describe("parseAttendeeRoute", () => {
  it("exposes the Overview, Items, Notes, and Activity tabs", () => {
    const tabs = [
      "overview",
      "items",
      "remarks",
      "activity",
    ] satisfies AttendeeDrawerTab[];

    expect(tabs).toEqual(["overview", "items", "remarks", "activity"]);
  });

  it("normalizes a missing guestlist segment to the all scope", () => {
    expect(parseAttendeeRoute({})).toEqual({
      guestlistSlug: ALL_GUESTLISTS_SLUG,
      drawer: { kind: "list" },
    });
  });

  it("reads a guestlist scope with no open attendee", () => {
    expect(parseAttendeeRoute({ drawerSegment: "crew" })).toEqual({
      guestlistSlug: "crew",
      drawer: { kind: "list" },
    });
  });

  it("opens an attendee by display id on Overview by default", () => {
    expect(
      parseAttendeeRoute({
        drawerSegment: "crew",
        drawerDetailSegment: "CRW-12",
      }),
    ).toEqual({
      guestlistSlug: "crew",
      drawer: { kind: "attendee", displayId: "CRW-12", tab: "overview" },
    });
  });

  it("opens the create pane for the `new` segment under the all scope", () => {
    expect(
      parseAttendeeRoute({
        drawerSegment: ALL_GUESTLISTS_SLUG,
        drawerDetailSegment: CREATE_DRAWER_SEGMENT,
      }),
    ).toEqual({
      guestlistSlug: ALL_GUESTLISTS_SLUG,
      drawer: { kind: "create" },
    });
  });

  it("opens the create pane scoped to a guestlist", () => {
    expect(
      parseAttendeeRoute({
        drawerSegment: "guests",
        drawerDetailSegment: CREATE_DRAWER_SEGMENT,
      }),
    ).toEqual({
      guestlistSlug: "guests",
      drawer: { kind: "create" },
    });
  });

  it("maps the third segment to the active tab", () => {
    expect(
      parseAttendeeRoute({
        drawerSegment: "crew",
        drawerDetailSegment: "CRW-12",
        drawerTabSegment: "remarks",
      }),
    ).toEqual({
      guestlistSlug: "crew",
      drawer: { kind: "attendee", displayId: "CRW-12", tab: "remarks" },
    });
  });

  it("keeps the all scope when an attendee is open", () => {
    expect(
      parseAttendeeRoute({
        drawerSegment: ALL_GUESTLISTS_SLUG,
        drawerDetailSegment: "GST-7",
        drawerTabSegment: "items",
      }),
    ).toEqual({
      guestlistSlug: "all",
      drawer: { kind: "attendee", displayId: "GST-7", tab: "items" },
    });
  });

  it("falls back to Overview for an unknown tab segment", () => {
    expect(
      parseAttendeeRoute({
        drawerSegment: "crew",
        drawerDetailSegment: "CRW-12",
        drawerTabSegment: "related",
      }),
    ).toEqual({
      guestlistSlug: "crew",
      drawer: { kind: "attendee", displayId: "CRW-12", tab: "overview" },
    });
  });
});
