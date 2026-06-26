import { randomUUID } from "node:crypto";
import { emptyTemplateDocument } from "@runsheet/validation";
import { expect, it } from "vitest";
import {
  events,
  guestlists,
  templateAssignments,
  templates,
  users,
  workspaces,
} from "../schema";
import { describeRepository } from "../test/helpers/repository-db";
import type { DbClient } from "../types";

const seed = async (db: DbClient) => {
  const [user] = await db
    .insert(users)
    .values({ email: `u-${randomUUID()}@example.com` })
    .returning();
  const [workspace] = await db
    .insert(workspaces)
    .values({ name: "Acme", slug: `acme-${randomUUID()}` })
    .returning();
  const [event] = await db
    .insert(events)
    .values({
      workspaceId: workspace?.id ?? "",
      name: "Launch",
      slug: `launch-${randomUUID()}`,
      timezone: "UTC",
      status: "active",
      createdBy: user?.id,
      updatedBy: user?.id,
    })
    .returning();
  const [template] = await db
    .insert(templates)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      type: "briefing_page",
      name: "Briefing",
      content: emptyTemplateDocument(),
      status: "active",
      createdBy: user?.id,
    })
    .returning();
  const [guestlist] = await db
    .insert(guestlists)
    .values({
      workspaceId: workspace?.id ?? "",
      eventId: event?.id ?? "",
      name: "Crew",
      slug: `crew-${randomUUID()}`,
      codePrefix: "CRW",
      sortOrder: 0,
      createdBy: user?.id,
    })
    .returning();
  if (!user || !workspace || !event || !template || !guestlist) {
    throw new Error("seed failed");
  }
  return {
    userId: user.id,
    workspaceId: workspace.id,
    eventId: event.id,
    templateId: template.id,
    guestlistId: guestlist.id,
  };
};

describeRepository("template assignment repositories", (ctx) => {
  it("upserts, finds, lists, and deletes a guestlist briefing assignment", async () => {
    const s = await seed(ctx.db);
    const slot = {
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      templateType: "briefing_page" as const,
      guestlistId: s.guestlistId,
      segmentId: null,
    };
    const created = await ctx.repos.templateAssignments.upsertAssignmentBySlot({
      ...slot,
      mode: "use_template",
      templateId: s.templateId,
      actorUserId: s.userId,
    });
    expect(created).toMatchObject({
      mode: "use_template",
      templateId: s.templateId,
    });

    expect(
      (await ctx.repos.templateAssignments.findAssignmentBySlot(slot))?.id,
    ).toBe(created.id);

    // upsert again on the same slot updates in place (idempotent) → disabled.
    const updated = await ctx.repos.templateAssignments.upsertAssignmentBySlot({
      ...slot,
      mode: "disabled",
      templateId: null,
      actorUserId: s.userId,
    });
    expect(updated.id).toBe(created.id);
    expect(updated.mode).toBe("disabled");

    expect(
      await ctx.repos.templateAssignments.listAssignmentsForEventType({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        templateType: "briefing_page",
      }),
    ).toHaveLength(1);

    const deleted =
      await ctx.repos.templateAssignments.deleteAssignmentBySlot(slot);
    expect(deleted?.id).toBe(created.id);
    expect(
      await ctx.repos.templateAssignments.findAssignmentBySlot(slot),
    ).toBeNull();
  });

  it("enforces one assignment per guestlist slot (partial unique index)", async () => {
    const s = await seed(ctx.db);
    const row = {
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      templateType: "briefing_page" as const,
      guestlistId: s.guestlistId,
      segmentId: null,
      mode: "use_template" as const,
      templateId: s.templateId,
    };
    await ctx.db.insert(templateAssignments).values(row);
    await expect(
      ctx.db.insert(templateAssignments).values(row),
    ).rejects.toThrow();
  });

  it("rejects a segment slot without a guestlist (check constraint)", async () => {
    const s = await seed(ctx.db);
    await expect(
      ctx.db.insert(templateAssignments).values({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        templateType: "briefing_page",
        guestlistId: null,
        segmentId: randomUUID(),
        mode: "use_template",
        templateId: s.templateId,
      }),
    ).rejects.toThrow();
  });

  it("rejects mode/template_id mismatch (check constraint)", async () => {
    const s = await seed(ctx.db);
    // use_template without a template.
    await expect(
      ctx.db.insert(templateAssignments).values({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        templateType: "briefing_page",
        guestlistId: s.guestlistId,
        segmentId: null,
        mode: "use_template",
        templateId: null,
      }),
    ).rejects.toThrow();
    // disabled with a template.
    await expect(
      ctx.db.insert(templateAssignments).values({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        templateType: "briefing_page",
        guestlistId: s.guestlistId,
        segmentId: null,
        mode: "disabled",
        templateId: s.templateId,
      }),
    ).rejects.toThrow();
  });

  it("counts/lists guestlists referencing a template via assignments", async () => {
    const s = await seed(ctx.db);
    await ctx.repos.templateAssignments.upsertAssignmentBySlot({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      templateType: "briefing_page",
      guestlistId: s.guestlistId,
      segmentId: null,
      mode: "use_template",
      templateId: s.templateId,
      actorUserId: s.userId,
    });
    expect(
      await ctx.repos.templates.countReferencingGuestlists(s.templateId),
    ).toBe(1);
    expect(
      (await ctx.repos.templates.findReferencingGuestlists(s.templateId)).map(
        (g) => g.id,
      ),
    ).toEqual([s.guestlistId]);
    expect(
      await ctx.repos.templates.countReferencingGuestlistsByIds({
        templateIds: [s.templateId],
      }),
    ).toEqual([{ templateId: s.templateId, count: 1 }]);
  });
});
