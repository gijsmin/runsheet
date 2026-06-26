import { randomUUID } from "node:crypto";
import { generateAccessKey } from "@runsheet/auth/access-key";
import {
  events,
  guestlists,
  templateAssignments,
  templates,
  users,
  workspaces,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import type { TemplateDocument } from "@runsheet/validation";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { beforeEach, expect, it } from "vitest";

const briefingContent: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hello " },
        { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
      ],
    },
  ],
};

const one = <T>(rows: T[], what: string): T => {
  const [row] = rows;
  if (!row) throw new Error(`seed ${what} failed`);
  return row;
};

const resolve = (app: TestApp["app"], body: unknown) =>
  app.inject({
    method: "POST",
    url: "/external/briefing/resolve",
    payload: body as object,
  });

describeWithTestApp("briefing resolve endpoint", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  const seed = async (opts: {
    withTemplate: boolean;
    content?: TemplateDocument;
  }) => {
    const db = testApp.getDb();
    const user = one(
      await db
        .insert(users)
        .values({ email: `u-${randomUUID()}@example.com` })
        .returning(),
      "user",
    );
    const workspace = one(
      await db
        .insert(workspaces)
        .values({ name: "Acme", slug: `acme-${randomUUID()}` })
        .returning(),
      "workspace",
    );
    const event = one(
      await db
        .insert(events)
        .values({
          workspaceId: workspace.id,
          name: "Launch",
          slug: `launch-${randomUUID()}`,
          timezone: "UTC",
          status: "active",
          createdBy: user.id,
          updatedBy: user.id,
        })
        .returning(),
      "event",
    );
    let templateId: string | null = null;
    if (opts.withTemplate) {
      const template = one(
        await db
          .insert(templates)
          .values({
            workspaceId: workspace.id,
            eventId: event.id,
            type: "briefing_page",
            name: "Briefing",
            content: opts.content ?? briefingContent,
            status: "active",
          })
          .returning(),
        "template",
      );
      templateId = template.id;
    }
    const guestlist = one(
      await db
        .insert(guestlists)
        .values({
          workspaceId: workspace.id,
          eventId: event.id,
          name: "Crew",
          slug: `crew-${randomUUID()}`,
          codePrefix: "CRW",
          sortOrder: 0,
        })
        .returning(),
      "guestlist",
    );
    if (templateId) {
      await db.insert(templateAssignments).values({
        workspaceId: workspace.id,
        eventId: event.id,
        templateType: "briefing_page",
        guestlistId: guestlist.id,
        mode: "use_template",
        templateId,
      });
    }
    const attendee = await testApp.repos.attendees.create({
      workspaceId: workspace.id,
      eventId: event.id,
      guestlistId: guestlist.id,
      displayNumber: 1,
      name: "Ada Lovelace",
      status: "approved",
    });
    const accessKey = generateAccessKey();
    await testApp.repos.attendees.setAccessKey({ id: attendee.id, accessKey });
    return {
      attendee,
      accessKey,
      workspaceId: workspace.id,
      eventId: event.id,
      guestlistId: guestlist.id,
    };
  };

  it("resolves an Approved attendee to an ok model, touches counters, sets headers", async () => {
    const { attendee, accessKey } = await seed({ withTemplate: true });
    const res = await resolve(testApp.app, { key: accessKey });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.state).toBe("ok");
    expect(body.model.type).toBe("doc");
    // The attendee.firstName variable resolved server-side.
    expect(JSON.stringify(body.model)).toContain("Ada");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");

    const reloaded = await testApp.repos.attendees.findById(attendee.id);
    expect(reloaded?.accessCount).toBe(1);
    expect(reloaded?.accessedAt).not.toBeNull();
  });

  it("returns generic unavailable for malformed / unknown / missing / non-string keys (no oracle)", async () => {
    await seed({ withTemplate: true });
    for (const payload of [
      { key: "short" },
      { key: generateAccessKey() },
      {},
      { key: 123 },
    ]) {
      const res = await resolve(testApp.app, payload);
      expect(res.statusCode).toBe(200);
      expect(res.json().state).toBe("unavailable");
    }
  });

  it("returns no_template when the guestlist has no briefing template", async () => {
    const { accessKey } = await seed({ withTemplate: false });
    const res = await resolve(testApp.app, { key: accessKey });
    expect(res.json().state).toBe("no_template");
  });

  it("gates a Declined attendee to unavailable", async () => {
    const { attendee, accessKey } = await seed({ withTemplate: true });
    await testApp.repos.attendees.update(attendee.id, { status: "declined" });
    const res = await resolve(testApp.app, { key: accessKey });
    expect(res.json().state).toBe("unavailable");
  });

  it("includes resolved smart-block models (attendee_details + assigned_items), not placeholders", async () => {
    const smartContent: TemplateDocument = {
      type: "doc",
      version: 1,
      content: [
        { type: "attendee_details", attrs: {} },
        {
          type: "assigned_items",
          attrs: { groupBy: "date", showStatus: false },
        },
      ],
    };
    const seeded = await seed({ withTemplate: true, content: smartContent });

    const field = await testApp.repos.customFields.create({
      workspaceId: seeded.workspaceId,
      eventId: seeded.eventId,
      guestlistId: seeded.guestlistId,
      label: "Company",
      key: "company",
      type: "text",
      sortOrder: 0,
    });
    await testApp.repos.attendeeCustomFieldValues.upsert({
      workspaceId: seeded.workspaceId,
      eventId: seeded.eventId,
      attendeeId: seeded.attendee.id,
      customFieldId: field.id,
      value: "Acme",
    });

    // One date-less item, assigned as two units → aggregates to "2 ×".
    const item = await testApp.repos.items.create({
      workspaceId: seeded.workspaceId,
      eventId: seeded.eventId,
      name: "Drink token",
      category: "voucher",
      appliesToMode: "not_date_specific",
      description: "Collect at the bar",
    });
    await testApp.repos.assignedItems.createMany([
      {
        workspaceId: seeded.workspaceId,
        eventId: seeded.eventId,
        attendeeId: seeded.attendee.id,
        itemId: item.id,
        status: "approved",
      },
      {
        workspaceId: seeded.workspaceId,
        eventId: seeded.eventId,
        attendeeId: seeded.attendee.id,
        itemId: item.id,
        status: "approved",
      },
    ]);

    const res = await resolve(testApp.app, { key: seeded.accessKey });
    const body = res.json() as {
      state: string;
      model: { content: Array<Record<string, unknown>> };
    };
    expect(body.state).toBe("ok");
    const nodes = body.model.content;

    const details = nodes.find((node) => node.type === "attendee_details") as
      | { rows: Array<{ label: string; value: string }> }
      | undefined;
    expect(details?.rows).toContainEqual({ label: "Company", value: "Acme" });
    expect(details?.rows).toContainEqual({ label: "Partner", value: "Crew" });

    const assigned = nodes.find((node) => node.type === "assigned_items") as
      | {
          groups: Array<{
            label: string;
            items: Array<Record<string, unknown>>;
          }>;
        }
      | undefined;
    expect(assigned?.groups[0]?.label).toBe("All event days");
    expect(assigned?.groups[0]?.items).toContainEqual({
      quantity: 2,
      name: "Drink token",
      note: "Collect at the bar",
    });

    // The smart blocks resolved to models — no raw placeholder leaked.
    expect(JSON.stringify(body.model)).not.toContain("dynamic_block");
  });
});
