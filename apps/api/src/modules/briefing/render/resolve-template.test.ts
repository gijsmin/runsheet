import type {
  Guestlist,
  Template,
  TemplateAssignment,
} from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import { resolveBriefingTemplateForAttendee } from "./resolve-template";

const guestlist = (): Guestlist =>
  ({ id: "gl-1", workspaceId: "ws-1" }) as unknown as Guestlist;

const template = (over: Partial<Template> = {}): Template =>
  ({
    id: "tpl-1",
    workspaceId: "ws-1",
    eventId: "ev-1",
    type: "briefing_page",
    status: "active",
    deletedAt: null,
    content: { type: "doc", version: 1, content: [] },
    ...over,
  }) as unknown as Template;

const assignment = (
  over: Partial<TemplateAssignment> = {},
): TemplateAssignment =>
  ({
    id: "asg-1",
    workspaceId: "ws-1",
    eventId: "ev-1",
    templateType: "briefing_page",
    guestlistId: "gl-1",
    segmentId: null,
    mode: "use_template",
    templateId: "tpl-1",
    ...over,
  }) as unknown as TemplateAssignment;

const makeRepos = (asg: TemplateAssignment | null, tpl: Template | null) =>
  ({
    templateAssignments: { findAssignmentBySlot: vi.fn(async () => asg) },
    templates: { findById: vi.fn(async () => tpl) },
  }) as unknown as Parameters<typeof resolveBriefingTemplateForAttendee>[0];

const run = (asg: TemplateAssignment | null, tpl: Template | null) =>
  resolveBriefingTemplateForAttendee(makeRepos(asg, tpl), {
    guestlist: guestlist(),
    eventId: "ev-1",
  });

describe("resolveBriefingTemplateForAttendee (single seam)", () => {
  it("returns no_template when the guestlist has no assignment", async () => {
    expect((await run(null, template())).kind).toBe("no_template");
  });

  it("returns no_template when the guestlist assignment is disabled", async () => {
    const result = await run(
      assignment({ mode: "disabled", templateId: null }),
      template(),
    );
    expect(result.kind).toBe("no_template");
  });

  it("returns unavailable_logged for a missing template", async () => {
    const result = await run(assignment({ templateId: "tpl-1" }), null);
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
    ["cross-workspace", { workspaceId: "ws-other" }],
  ])("returns unavailable_logged for a %s template", async (_label, over) => {
    const result = await run(
      assignment({ templateId: "tpl-1" }),
      template(over),
    );
    expect(result.kind).toBe("unavailable_logged");
  });

  it("returns ok for a live, same-event briefing_page template", async () => {
    const result = await run(assignment({ templateId: "tpl-1" }), template());
    expect(result).toMatchObject({ kind: "ok" });
  });
});
