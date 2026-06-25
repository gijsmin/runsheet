import { randomUUID } from "node:crypto";
import { generateAccessKey } from "@runsheet/auth/access-key";
import {
  events,
  guestlists,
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

  const seed = async (opts: { withTemplate: boolean }) => {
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
            content: briefingContent,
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
          briefingTemplateId: templateId,
        })
        .returning(),
      "guestlist",
    );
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
    return { attendee, accessKey };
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
});
