import type { Template, TemplateAssignment } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import {
  type ResolveTemplateContext,
  resolveTemplate,
} from "./resolve-template";

const WS = "ws-1";
const EV = "ev-1";

const makeTemplate = (over: Partial<Template> = {}): Template =>
  ({
    id: "tpl-1",
    workspaceId: WS,
    eventId: EV,
    type: "briefing_page",
    status: "active",
    deletedAt: null,
    ...over,
  }) as unknown as Template;

const makeAssignment = (
  over: Partial<TemplateAssignment> = {},
): TemplateAssignment =>
  ({
    id: "asg-1",
    workspaceId: WS,
    eventId: EV,
    templateType: "briefing_page",
    guestlistId: "gl-1",
    segmentId: null,
    mode: "use_template",
    templateId: "tpl-1",
    ...over,
  }) as unknown as TemplateAssignment;

type SlotKey = "segment" | "guestlist" | "event_default";
const slotKey = (
  guestlistId: string | null,
  segmentId: string | null,
): SlotKey =>
  segmentId ? "segment" : guestlistId ? "guestlist" : "event_default";

const makeRepos = (opts: {
  assignments?: Partial<Record<SlotKey, TemplateAssignment | null>>;
  templatesById?: Record<string, Template | null>;
}) => {
  const findAssignmentBySlot = vi.fn(
    async (slot: {
      workspaceId: string;
      eventId: string;
      templateType: string;
      guestlistId: string | null;
      segmentId: string | null;
    }) => opts.assignments?.[slotKey(slot.guestlistId, slot.segmentId)] ?? null,
  );
  const findById = vi.fn(
    async (id: string) => opts.templatesById?.[id] ?? null,
  );
  const repos = {
    templateAssignments: { findAssignmentBySlot },
    templates: { findById },
  } as unknown as Parameters<typeof resolveTemplate>[0];
  return { repos, findAssignmentBySlot, findById };
};

const ctx = (
  over: Partial<ResolveTemplateContext> = {},
): ResolveTemplateContext => ({
  workspaceId: WS,
  eventId: EV,
  templateType: "briefing_page",
  guestlistId: "gl-1",
  ...over,
});

describe("resolveTemplate", () => {
  it("resolves the guestlist slot to a usable template", async () => {
    const { repos } = makeRepos({
      assignments: { guestlist: makeAssignment({ templateId: "tpl-1" }) },
      templatesById: { "tpl-1": makeTemplate() },
    });
    const result = await resolveTemplate(repos, ctx());
    expect(result.source).toBe("guestlist");
    expect(result.template?.id).toBe("tpl-1");
  });

  it("returns none when no slot has an assignment", async () => {
    const { repos } = makeRepos({});
    const result = await resolveTemplate(repos, ctx());
    expect(result).toMatchObject({ template: null, source: "none" });
  });

  it("stops on a disabled slot without falling through", async () => {
    const { repos, findById } = makeRepos({
      assignments: {
        guestlist: makeAssignment({ mode: "disabled", templateId: null }),
        event_default: makeAssignment({
          guestlistId: null,
          templateId: "tpl-1",
        }),
      },
      templatesById: { "tpl-1": makeTemplate() },
    });
    const result = await resolveTemplate(
      repos,
      ctx({ includeEventDefault: true }),
    );
    expect(result).toMatchObject({ template: null, source: "disabled" });
    expect(findById).not.toHaveBeenCalled();
  });

  it("reports unusable_assignment_fallthrough with reason missing", async () => {
    const { repos } = makeRepos({
      assignments: { guestlist: makeAssignment({ templateId: "tpl-x" }) },
      templatesById: {},
    });
    const result = await resolveTemplate(repos, ctx());
    expect(result).toMatchObject({
      template: null,
      source: "unusable_assignment_fallthrough",
      unusableTemplateId: "tpl-x",
      unusableReason: "missing",
    });
  });

  it.each([
    ["deleted", { deletedAt: new Date() }],
    ["archived", { status: "archived" as Template["status"] }],
    ["wrong-type", { type: "order_page" as Template["type"] }],
    ["cross-event", { eventId: "ev-other" }],
    ["cross-workspace", { workspaceId: "ws-other" }],
  ])(
    "falls through a %s guestlist template (reason invalid)",
    async (_l, over) => {
      const { repos } = makeRepos({
        assignments: { guestlist: makeAssignment({ templateId: "tpl-1" }) },
        templatesById: { "tpl-1": makeTemplate(over) },
      });
      const result = await resolveTemplate(repos, ctx());
      expect(result).toMatchObject({
        template: null,
        source: "unusable_assignment_fallthrough",
        unusableTemplateId: "tpl-1",
        unusableReason: "invalid",
      });
    },
  );

  it("excludes the event-default slot by default", async () => {
    const { repos, findAssignmentBySlot } = makeRepos({
      assignments: {
        event_default: makeAssignment({
          guestlistId: null,
          templateId: "tpl-1",
        }),
      },
      templatesById: { "tpl-1": makeTemplate() },
    });
    const result = await resolveTemplate(repos, ctx());
    expect(result.source).toBe("none");
    // The event-default slot (guestlistId null) is never queried.
    expect(
      findAssignmentBySlot.mock.calls.some(
        ([slot]) => slot.guestlistId === null,
      ),
    ).toBe(false);
  });

  it("consults the event-default slot only when includeEventDefault is true", async () => {
    const { repos } = makeRepos({
      assignments: {
        event_default: makeAssignment({
          guestlistId: null,
          templateId: "tpl-1",
        }),
      },
      templatesById: { "tpl-1": makeTemplate() },
    });
    const result = await resolveTemplate(
      repos,
      ctx({ includeEventDefault: true }),
    );
    expect(result.source).toBe("event_default");
    expect(result.template?.id).toBe("tpl-1");
  });

  it("prefers the guestlist slot over the event-default slot", async () => {
    const { repos } = makeRepos({
      assignments: {
        guestlist: makeAssignment({ templateId: "tpl-gl" }),
        event_default: makeAssignment({
          guestlistId: null,
          templateId: "tpl-ev",
        }),
      },
      templatesById: {
        "tpl-gl": makeTemplate({ id: "tpl-gl" }),
        "tpl-ev": makeTemplate({ id: "tpl-ev" }),
      },
    });
    const result = await resolveTemplate(
      repos,
      ctx({ includeEventDefault: true }),
    );
    expect(result.source).toBe("guestlist");
    expect(result.template?.id).toBe("tpl-gl");
  });

  it("falls through an unusable guestlist slot to a usable event-default", async () => {
    const { repos } = makeRepos({
      assignments: {
        guestlist: makeAssignment({ templateId: "tpl-bad" }),
        event_default: makeAssignment({
          guestlistId: null,
          templateId: "tpl-ev",
        }),
      },
      templatesById: { "tpl-ev": makeTemplate({ id: "tpl-ev" }) },
    });
    const result = await resolveTemplate(
      repos,
      ctx({ includeEventDefault: true }),
    );
    expect(result.source).toBe("event_default");
    expect(result.template?.id).toBe("tpl-ev");
  });

  it("prefers the segment slot over the guestlist slot", async () => {
    const { repos } = makeRepos({
      assignments: {
        segment: makeAssignment({ segmentId: "sg-1", templateId: "tpl-sg" }),
        guestlist: makeAssignment({ templateId: "tpl-gl" }),
      },
      templatesById: {
        "tpl-sg": makeTemplate({ id: "tpl-sg" }),
        "tpl-gl": makeTemplate({ id: "tpl-gl" }),
      },
    });
    const result = await resolveTemplate(repos, ctx({ segmentId: "sg-1" }));
    expect(result.source).toBe("segment");
    expect(result.template?.id).toBe("tpl-sg");
  });

  it("scopes every assignment read to the context workspace and event", async () => {
    const { repos, findAssignmentBySlot } = makeRepos({
      assignments: { guestlist: makeAssignment({ templateId: "tpl-1" }) },
      templatesById: { "tpl-1": makeTemplate() },
    });
    await resolveTemplate(repos, ctx());
    for (const [slot] of findAssignmentBySlot.mock.calls) {
      expect(slot.workspaceId).toBe(WS);
      expect(slot.eventId).toBe(EV);
    }
  });
});
