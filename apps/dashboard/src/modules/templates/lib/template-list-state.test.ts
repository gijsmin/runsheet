import { describe, expect, it } from "vitest";
import type { TemplateRecord } from "../api/use-template-mutations";
import { filterTemplates, getTemplateEditorMode } from "./template-list-state";

const template = (over: Partial<TemplateRecord>): TemplateRecord =>
  ({
    id: "t1",
    type: "BRIEFING_PAGE",
    name: "Arrival briefing",
    description: null,
    content: { type: "doc", version: 1, content: [] },
    styleConfiguration: null,
    status: "ACTIVE",
    referencedByCount: 0,
    createdAt: "",
    updatedAt: "",
    ...over,
  }) as TemplateRecord;

describe("filterTemplates", () => {
  const active = template({ id: "a", name: "Arrival", status: "ACTIVE" });
  const archived = template({ id: "b", name: "Old order", status: "ARCHIVED" });
  const list = [active, archived];

  it("filters by status", () => {
    expect(filterTemplates(list, "active", "").map((t) => t.id)).toEqual(["a"]);
    expect(filterTemplates(list, "archived", "").map((t) => t.id)).toEqual([
      "b",
    ]);
    expect(filterTemplates(list, "all", "").map((t) => t.id)).toEqual([
      "a",
      "b",
    ]);
  });

  it("filters by search over name and type", () => {
    expect(filterTemplates(list, "all", "arriv").map((t) => t.id)).toEqual([
      "a",
    ]);
    expect(filterTemplates(list, "all", "order").map((t) => t.id)).toEqual([
      "b",
    ]);
  });
});

describe("getTemplateEditorMode", () => {
  const tpl = template({ id: "x" });

  it("returns create for the /new route", () => {
    expect(
      getTemplateEditorMode({
        isNew: true,
        template: null,
        fetching: false,
        templateCount: 0,
      }).kind,
    ).toBe("create");
  });

  it("returns edit when the record is loaded", () => {
    expect(
      getTemplateEditorMode({
        isNew: false,
        template: tpl,
        fetching: false,
        templateCount: 1,
      }).kind,
    ).toBe("edit");
  });

  it("returns loading while the list is still fetching and empty", () => {
    expect(
      getTemplateEditorMode({
        isNew: false,
        template: null,
        fetching: true,
        templateCount: 0,
      }).kind,
    ).toBe("loading");
  });

  it("returns not-found once the list loaded without the id", () => {
    expect(
      getTemplateEditorMode({
        isNew: false,
        template: null,
        fetching: false,
        templateCount: 1,
      }).kind,
    ).toBe("not-found");
  });
});
