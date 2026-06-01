import { describe, expect, it } from "vitest";
import { parseItemEditorRouteState } from "./item-route-state";

describe("parseItemEditorRouteState", () => {
  it("returns list when no params are present", () => {
    expect(parseItemEditorRouteState({})).toEqual({ kind: "list" });
  });

  it("returns create with details tab when itemId is 'new' and no tab", () => {
    expect(parseItemEditorRouteState({ itemId: "new" })).toEqual({
      kind: "create",
      tab: "details",
    });
  });

  it("returns create with rules tab when itemId is 'new' and tab is 'rules'", () => {
    expect(parseItemEditorRouteState({ itemId: "new", tab: "rules" })).toEqual({
      kind: "create",
      tab: "rules",
    });
  });

  it("returns edit with details tab when a real itemId is present", () => {
    expect(parseItemEditorRouteState({ itemId: "abc" })).toEqual({
      kind: "edit",
      itemId: "abc",
      tab: "details",
    });
  });

  it("returns edit with rules tab when itemId and tab='rules' are present", () => {
    expect(parseItemEditorRouteState({ itemId: "abc", tab: "rules" })).toEqual({
      kind: "edit",
      itemId: "abc",
      tab: "rules",
    });
  });

  it("falls back to details tab for unknown tab values", () => {
    expect(
      parseItemEditorRouteState({ itemId: "abc", tab: "garbage" }),
    ).toEqual({ kind: "edit", itemId: "abc", tab: "details" });
  });

  it("returns list when tab is present without itemId", () => {
    expect(parseItemEditorRouteState({ tab: "rules" })).toEqual({
      kind: "list",
    });
  });

  it("treats empty-string itemId as absent (returns list)", () => {
    expect(parseItemEditorRouteState({ itemId: "" })).toEqual({ kind: "list" });
  });
});
