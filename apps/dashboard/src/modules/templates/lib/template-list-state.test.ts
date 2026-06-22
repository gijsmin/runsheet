import { describe, expect, it } from "vitest";
import type { TemplateRecord } from "../api/use-template-mutations";
import {
  filterTemplates,
  getTemplateDetailMode,
  templateActionWouldDiscard,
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

describe("getTemplateDetailMode", () => {
  it("returns create / edit / empty / not-found", () => {
    const tpl = template({ id: "x" });
    expect(
      getTemplateDetailMode({
        routeState: { kind: "create" },
        selectedTemplate: null,
        fetching: false,
        templateCount: 0,
      }).kind,
    ).toBe("create");
    expect(
      getTemplateDetailMode({
        routeState: { kind: "edit", templateId: "x" },
        selectedTemplate: tpl,
        fetching: false,
        templateCount: 1,
      }).kind,
    ).toBe("edit");
    expect(
      getTemplateDetailMode({
        routeState: { kind: "list" },
        selectedTemplate: null,
        fetching: false,
        templateCount: 1,
      }).kind,
    ).toBe("empty");
    expect(
      getTemplateDetailMode({
        routeState: { kind: "edit", templateId: "missing" },
        selectedTemplate: null,
        fetching: false,
        templateCount: 1,
      }).kind,
    ).toBe("not-found");
  });
});

describe("templateActionWouldDiscard", () => {
  it("defers only when dirty and the action leaves the current editor", () => {
    const routeState = { kind: "edit", templateId: "x" } as const;
    expect(
      templateActionWouldDiscard({
        dirty: false,
        routeState,
        action: { kind: "create" },
      }),
    ).toBe(false);
    expect(
      templateActionWouldDiscard({
        dirty: true,
        routeState,
        action: { kind: "select", templateId: "y" },
      }),
    ).toBe(true);
    expect(
      templateActionWouldDiscard({
        dirty: true,
        routeState,
        action: { kind: "select", templateId: "x" },
      }),
    ).toBe(false);
  });
});
