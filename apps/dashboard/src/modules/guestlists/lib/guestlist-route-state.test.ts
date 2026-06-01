import { describe, expect, it } from "vitest";
import { parseGuestlistEditorRouteState } from "./guestlist-route-state";

describe("parseGuestlistEditorRouteState", () => {
  it("returns list when no params are present", () => {
    expect(parseGuestlistEditorRouteState({})).toEqual({ kind: "list" });
  });

  it("returns create with details tab when guestlistId is 'new' and no tab", () => {
    expect(parseGuestlistEditorRouteState({ guestlistId: "new" })).toEqual({
      kind: "create",
      tab: "details",
    });
  });

  it("forces details tab in create mode even when tab is 'fields'", () => {
    expect(
      parseGuestlistEditorRouteState({ guestlistId: "new", tab: "fields" }),
    ).toEqual({ kind: "create", tab: "details" });
  });

  it("returns edit with details tab when a real guestlistId is present", () => {
    expect(parseGuestlistEditorRouteState({ guestlistId: "abc" })).toEqual({
      kind: "edit",
      guestlistId: "abc",
      tab: "details",
    });
  });

  it("returns edit with fields tab when guestlistId and tab='fields' are present", () => {
    expect(
      parseGuestlistEditorRouteState({ guestlistId: "abc", tab: "fields" }),
    ).toEqual({ kind: "edit", guestlistId: "abc", tab: "fields" });
  });

  it("falls back to details tab for unknown tab values", () => {
    expect(
      parseGuestlistEditorRouteState({ guestlistId: "abc", tab: "garbage" }),
    ).toEqual({ kind: "edit", guestlistId: "abc", tab: "details" });
  });

  it("returns list when tab is present without guestlistId", () => {
    expect(parseGuestlistEditorRouteState({ tab: "fields" })).toEqual({
      kind: "list",
    });
  });

  it("treats empty-string guestlistId as absent (returns list)", () => {
    expect(parseGuestlistEditorRouteState({ guestlistId: "" })).toEqual({
      kind: "list",
    });
  });
});
