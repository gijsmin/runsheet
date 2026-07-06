import { randomUUID } from "node:crypto";
import type { BlockNode, TemplateDocument } from "@runsheet/validation";
import { expect, it } from "vitest";
import { events, users, workspaces } from "../../schema";
import { describeRepository } from "../../test/helpers/repository-db";
import type { DbClient } from "../../types";
import { seedAppTemplates, seedBriefingAssignments } from "./templates";

const seedBase = async (db: DbClient) => {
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
  if (!user || !workspace || !event) throw new Error("seed failed");
  return { userId: user.id, workspaceId: workspace.id, eventId: event.id };
};

const fileDownloads = (
  content: unknown,
): Extract<
  BlockNode,
  {
    type: "file_download";
  }
>[] => {
  const out: Extract<BlockNode, { type: "file_download" }>[] = [];
  const visit = (nodes: readonly unknown[]) => {
    for (const node of nodes) {
      if (typeof node !== "object" || node === null) continue;
      const block = node as BlockNode;
      if (block.type === "file_download") out.push(block);
      if ("content" in block && Array.isArray(block.content)) {
        visit(block.content);
      }
    }
  };
  const doc = content as TemplateDocument;
  visit(doc.content);
  return out;
};

describeRepository("seedAppTemplates", (ctx) => {
  it("seeds the briefing PDF as uploaded template media", async () => {
    const { userId, workspaceId, eventId } = await seedBase(ctx.db);

    await seedAppTemplates(ctx.repos, {
      workspaceId,
      eventId,
      createdBy: userId,
    });

    const template = await ctx.repos.templates.findByEventTypeAndName({
      eventId,
      type: "briefing_page",
      name: "Guest list confirmation",
    });
    const download = fileDownloads(template?.content).at(0);
    expect(download?.attrs.label).toBe("Travel & site map.pdf");

    const file = await ctx.repos.files.findById(download?.attrs.fileId ?? "");
    expect(file).toMatchObject({
      workspaceId,
      eventId,
      kind: "template_media",
      status: "uploaded",
      name: "Travel & site map.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1_200_000,
    });
  });
});

describeRepository("seedBriefingAssignments", (ctx) => {
  it("assigns the briefing template to each guestlist via template_assignments", async () => {
    const { userId, workspaceId, eventId } = await seedBase(ctx.db);
    const guestlist = await ctx.repos.guestlists.create({
      workspaceId,
      eventId,
      name: "Crew",
      slug: `crew-${randomUUID()}`,
      codePrefix: "CRW",
      sortOrder: 0,
      createdBy: userId,
    });
    await seedAppTemplates(ctx.repos, {
      workspaceId,
      eventId,
      createdBy: userId,
    });

    await seedBriefingAssignments(ctx.repos, {
      workspaceId,
      eventId,
      createdBy: userId,
    });

    const assignment = await ctx.repos.templateAssignments.findAssignmentBySlot(
      {
        workspaceId,
        eventId,
        templateType: "briefing_page",
        guestlistId: guestlist.id,
        segmentId: null,
      },
    );
    expect(assignment?.mode).toBe("use_template");
    expect(assignment?.templateId).not.toBeNull();

    // The assigned template is an active briefing_page in this event, so the
    // seeded attendee's briefing resolves through resolveTemplate.
    const template = await ctx.repos.templates.findById(
      assignment?.templateId ?? "",
    );
    expect(template).toMatchObject({
      type: "briefing_page",
      status: "active",
      eventId,
    });

    // Seeder writes guestlist-level slots only — never an event-default.
    const all = await ctx.repos.templateAssignments.listAssignmentsForEventType(
      { workspaceId, eventId, templateType: "briefing_page" },
    );
    expect(all).toHaveLength(1);
    expect(all.every((a) => a.guestlistId !== null)).toBe(true);

    // Idempotent: a rerun updates in place rather than duplicating.
    await seedBriefingAssignments(ctx.repos, {
      workspaceId,
      eventId,
      createdBy: userId,
    });
    expect(
      await ctx.repos.templateAssignments.listAssignmentsForEventType({
        workspaceId,
        eventId,
        templateType: "briefing_page",
      }),
    ).toHaveLength(1);
  });
});
