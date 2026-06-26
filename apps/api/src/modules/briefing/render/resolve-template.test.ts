import type { Guestlist, Template } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import { resolveBriefingTemplateForAttendee } from "./resolve-template";

const guestlist = (briefingTemplateId: string | null): Guestlist =>
  ({ id: "gl-1", briefingTemplateId }) as unknown as Guestlist;

const template = (over: Partial<Template> = {}): Template =>
  ({
    id: "tpl-1",
    eventId: "ev-1",
    type: "briefing_page",
    status: "active",
    deletedAt: null,
    content: { type: "doc", version: 1, content: [] },
    ...over,
  }) as unknown as Template;

const makeRepos = (tpl: Template | null) =>
  ({
    templates: { findById: vi.fn(async () => tpl) },
  }) as unknown as Parameters<typeof resolveBriefingTemplateForAttendee>[0];

const run = (gl: Guestlist, tpl: Template | null) =>
  resolveBriefingTemplateForAttendee(makeRepos(tpl), {
    guestlist: gl,
    eventId: "ev-1",
  });

describe("resolveBriefingTemplateForAttendee (single seam)", () => {
  it("returns no_template when the guestlist has no briefing template", async () => {
    expect((await run(guestlist(null), template())).kind).toBe("no_template");
  });

  it("returns unavailable_logged for a missing template", async () => {
    const result = await run(guestlist("tpl-1"), null);
    expect(result).toMatchObject({
      kind: "unavailable_logged",
      templateId: "tpl-1",
    });
  });

  it.each([
    ["deleted", { deletedAt: new Date() }],
    ["archived", { status: "archived" as Template["status"] }],
    ["cross-event", { eventId: "other-event" }],
    ["wrong-type", { type: "order_page" as Template["type"] }],
  ])("returns unavailable_logged for a %s template", async (_label, over) => {
    const result = await run(guestlist("tpl-1"), template(over));
    expect(result.kind).toBe("unavailable_logged");
  });

  it("returns ok for a live, same-event briefing_page template", async () => {
    const result = await run(guestlist("tpl-1"), template());
    expect(result).toMatchObject({ kind: "ok" });
  });
});
