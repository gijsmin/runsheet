import type { Template } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import { templateFieldResolvers } from "./fields";
import { toTemplateParent } from "./mapper";

const CONTENT = { version: 1, blocks: [] } as unknown as Template["content"];
const STYLE = {
  fontFamily: "sans",
} as unknown as Template["styleConfiguration"];

const fullRow = (): Template =>
  ({
    id: "tpl-1",
    workspaceId: "ws-1",
    eventId: "ev-1",
    type: "briefing_page",
    name: "Briefing",
    description: null,
    subject: null,
    content: CONTENT,
    styleConfiguration: STYLE,
    status: "active",
    createdBy: null,
    updatedBy: null,
    archivedAt: null,
    deletedAt: null,
    createdAt: new Date("2026-05-01T00:00:00.000Z"),
    updatedAt: new Date("2026-05-01T00:00:00.000Z"),
  }) satisfies Template;

// The list repo reads omit content/styleConfiguration.
const listRow = () => {
  const { content: _c, styleConfiguration: _s, ...rest } = fullRow();
  return rest;
};

const call = <K extends "content" | "styleConfiguration">(
  field: K,
  parent: ReturnType<typeof toTemplateParent>,
  loadById: ReturnType<typeof vi.fn>,
) => {
  const resolver = templateFieldResolvers[field] as unknown as (
    parent: ReturnType<typeof toTemplateParent>,
    args: Record<PropertyKey, never>,
    ctx: unknown,
    info: never,
  ) => unknown;
  const ctx = { loaders: { templateById: { load: loadById } } };
  return resolver(parent, {}, ctx, {} as never);
};

describe("templateFieldResolvers content/styleConfiguration", () => {
  it("returns content from a full (by-id path) parent without loading", async () => {
    const load = vi.fn();
    const result = await call("content", toTemplateParent(fullRow()), load);
    expect(result).toBe(CONTENT);
    expect(load).not.toHaveBeenCalled();
  });

  it("lazily loads content for a list-path parent via templateById", async () => {
    const load = vi.fn().mockResolvedValue(fullRow());
    const parent = toTemplateParent(listRow());
    expect("content" in parent).toBe(false);
    const result = await call("content", parent, load);
    expect(result).toBe(CONTENT);
    expect(load).toHaveBeenCalledWith("tpl-1");
  });

  it("throws when a list-path parent's template can no longer be loaded", async () => {
    const load = vi.fn().mockResolvedValue(null);
    await expect(
      call("content", toTemplateParent(listRow()), load),
    ).rejects.toThrow(/content could not be resolved/i);
  });

  it("returns styleConfiguration from a full parent without loading", async () => {
    const load = vi.fn();
    const result = await call(
      "styleConfiguration",
      toTemplateParent(fullRow()),
      load,
    );
    expect(result).toBe(STYLE);
    expect(load).not.toHaveBeenCalled();
  });

  it("lazily loads styleConfiguration for a list-path parent", async () => {
    const load = vi.fn().mockResolvedValue(fullRow());
    const result = await call(
      "styleConfiguration",
      toTemplateParent(listRow()),
      load,
    );
    expect(result).toBe(STYLE);
    expect(load).toHaveBeenCalledWith("tpl-1");
  });

  it("returns null styleConfiguration when the lazy load misses", async () => {
    const load = vi.fn().mockResolvedValue(null);
    const result = await call(
      "styleConfiguration",
      toTemplateParent(listRow()),
      load,
    );
    expect(result).toBeNull();
  });
});
