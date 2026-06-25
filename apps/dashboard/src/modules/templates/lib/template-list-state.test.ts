import { describe, expect, it } from "vitest";
import type { TemplateRecord } from "../api/use-template-mutations";
import {
  filterTemplates,
  getTemplateEditorMode,
  getTemplateStatusCounts,
  getTemplateTypeCounts,
  toTemplateListRow,
} from "./template-list-state";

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
  const active = template({
    id: "a",
    name: "Arrival",
    description: "Welcome and gate info",
    type: "BRIEFING_PAGE",
    status: "ACTIVE",
  });
  const archived = template({
    id: "b",
    name: "Old order",
    description: null,
    type: "ORDER_EMAIL",
    status: "ARCHIVED",
  });
  const list = [active, archived];

  it("filters by status", () => {
    expect(filterTemplates(list, "active", "all", "").map((t) => t.id)).toEqual(
      ["a"],
    );
    expect(
      filterTemplates(list, "archived", "all", "").map((t) => t.id),
    ).toEqual(["b"]);
  });

  it("filters by type", () => {
    expect(
      filterTemplates(list, "active", "BRIEFING_PAGE", "").map((t) => t.id),
    ).toEqual(["a"]);
    expect(
      filterTemplates(list, "archived", "ORDER_EMAIL", "").map((t) => t.id),
    ).toEqual(["b"]);
  });

  it("searches over name and description", () => {
    expect(
      filterTemplates(list, "active", "all", "arriv").map((t) => t.id),
    ).toEqual(["a"]);
    expect(
      filterTemplates(list, "active", "all", "gate").map((t) => t.id),
    ).toEqual(["a"]);
    expect(
      filterTemplates(list, "archived", "all", "order").map((t) => t.id),
    ).toEqual(["b"]);
  });

  it("combines status, type and search", () => {
    expect(
      filterTemplates(list, "active", "BRIEFING_PAGE", "welcome").map(
        (t) => t.id,
      ),
    ).toEqual(["a"]);
    expect(
      filterTemplates(list, "archived", "BRIEFING_PAGE", "").map((t) => t.id),
    ).toEqual([]);
  });
});

describe("template facet counts", () => {
  const list = [
    template({ id: "1", type: "ATTENDEE_EMAIL", status: "ACTIVE" }),
    template({ id: "2", type: "ORDER_EMAIL", status: "ACTIVE" }),
    template({ id: "3", type: "BRIEFING_PAGE", status: "ACTIVE" }),
    template({ id: "4", type: "BRIEFING_PAGE", status: "ARCHIVED" }),
    template({ id: "5", type: "ORDER_PAGE", status: "ACTIVE" }),
  ];

  it("counts statuses from the full list", () => {
    expect(getTemplateStatusCounts(list)).toEqual({
      active: 4,
      archived: 1,
    });
  });

  it("counts types from the full list", () => {
    expect(getTemplateTypeCounts(list)).toEqual({
      all: 5,
      ATTENDEE_EMAIL: 1,
      ORDER_EMAIL: 1,
      BRIEFING_PAGE: 2,
      ORDER_PAGE: 1,
    });
  });
});

describe("toTemplateListRow", () => {
  it("maps record fields and derives the used-by descriptor", () => {
    const row = toTemplateListRow(
      template({
        id: "r1",
        name: "Briefing",
        description: "Gate info",
        type: "BRIEFING_PAGE",
        status: "ACTIVE",
        referencedByCount: 3,
        updatedAt: "2026-06-20T00:00:00.000Z",
      }),
    );
    expect(row).toEqual({
      id: "r1",
      name: "Briefing",
      description: "Gate info",
      type: "BRIEFING_PAGE",
      status: "ACTIVE",
      usedBy: { kind: "count", count: 3 },
      updatedAt: "2026-06-20T00:00:00.000Z",
    });
  });

  it("resolves a 'none' used-by when nothing references the template", () => {
    expect(
      toTemplateListRow(template({ referencedByCount: 0 })).usedBy,
    ).toEqual({ kind: "none" });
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
