import { randomUUID } from "node:crypto";
import { emailOutbox, templates } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { decryptOutboxBody } from "@runsheet/email/outbox/body-encryption";
import { parseTemplateDocument } from "@runsheet/validation";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
  seedAttendeeViewer,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  type AuthHeaders,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { env } from "@/app/config";

const SEND = /* GraphQL */ `
  mutation Send($templateId: ID!, $attendeeId: ID!) {
    sendAttendeeTemplateEmail(templateId: $templateId, attendeeId: $attendeeId) {
      status
      emailId
      message
    }
  }
`;

const emailDoc = parseTemplateDocument({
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
    {
      type: "email_button",
      attrs: { label: "Confirm attendance", style: "primary" },
    },
  ],
});

describeWithTestApp("sendAttendeeTemplateEmail", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  const send = (auth: AuthHeaders, templateId: string, attendeeId: string) =>
    postGraphQL<{
      sendAttendeeTemplateEmail: {
        status: string;
        emailId: string | null;
        message: string | null;
      };
    }>({
      app: testApp.app,
      query: SEND,
      variables: { templateId, attendeeId },
      headers: auth,
    });

  const insertTemplate = async (
    f: AttendeeFixture,
    overrides: { type?: string; subject?: string | null } = {},
  ) => {
    const [tpl] = await testApp
      .getDb()
      .insert(templates)
      .values({
        workspaceId: f.workspaceId,
        eventId: f.eventId,
        type: (overrides.type ?? "attendee_email") as "attendee_email",
        name: `Email ${randomUUID().slice(0, 8)}`,
        subject:
          overrides.subject === undefined
            ? "Hi {{ attendee.firstName }}"
            : overrides.subject,
        content: emailDoc,
      })
      .returning();
    if (!tpl) throw new Error("failed to seed template");
    return tpl;
  };

  const seedAttendee = (f: AttendeeFixture, email: string | null) =>
    testApp.repos.attendees.create({
      workspaceId: f.workspaceId,
      eventId: f.eventId,
      guestlistId: f.crewGuestlist.id,
      displayNumber: 1,
      name: "Ada Lovelace",
      status: "approved",
      source: "internal",
      email,
      createdBy: f.owner.id,
      updatedBy: f.owner.id,
    });

  // Count only our attendee emails — fixtures enqueue unrelated system emails.
  const countAttendeeEmails = async () =>
    (
      await testApp
        .getDb()
        .select()
        .from(emailOutbox)
        .where(eq(emailOutbox.templateKey, "attendee_email.v1"))
    ).length;

  it("queues a rendered attendee email with the injected action URL", async () => {
    const f = await seedAttendeeFixture(testApp);
    const tpl = await insertTemplate(f);
    const attendee = await seedAttendee(f, "ada@example.com");

    const body = await send(f.owner.auth, tpl.id, attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.sendAttendeeTemplateEmail.status).toBe("QUEUED");
    const emailId = body.data?.sendAttendeeTemplateEmail.emailId;
    if (!emailId) throw new Error("expected an outbox email id");

    const [row] = await testApp
      .getDb()
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.id, emailId));
    if (!row) throw new Error("outbox row not found");
    if (!row.html || !row.text) throw new Error("outbox body missing");
    expect(row.recipientEmail).toBe("ada@example.com");
    expect(row.subject).toBe("Hi Ada");
    expect(row.templateKey).toBe("attendee_email.v1");
    const html = decryptOutboxBody(row.html, env.email.outboxBodyEncryptionKey);
    const text = decryptOutboxBody(row.text, env.email.outboxBodyEncryptionKey);
    expect(html).toContain("Hello Ada");
    expect(html).toContain(`/b/${attendee.accessKey}`);
    expect(text).toContain(`/b/${attendee.accessKey}`);
  });

  it("rejects an attendee with no email and does not enqueue", async () => {
    const f = await seedAttendeeFixture(testApp);
    const tpl = await insertTemplate(f);
    const attendee = await seedAttendee(f, null);

    const body = await send(f.owner.auth, tpl.id, attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.sendAttendeeTemplateEmail.status).toBe(
      "MISSING_RECIPIENT",
    );
    expect(await countAttendeeEmails()).toBe(0);
  });

  it("does not enqueue when the render fails (missing subject)", async () => {
    const f = await seedAttendeeFixture(testApp);
    const tpl = await insertTemplate(f, { subject: null });
    const attendee = await seedAttendee(f, "ada@example.com");

    const body = await send(f.owner.auth, tpl.id, attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.sendAttendeeTemplateEmail.status).toBe("MISSING_SUBJECT");
    expect(await countAttendeeEmails()).toBe(0);
  });

  it("rejects a non-attendee_email template", async () => {
    const f = await seedAttendeeFixture(testApp);
    const [briefing] = await testApp
      .getDb()
      .insert(templates)
      .values({
        workspaceId: f.workspaceId,
        eventId: f.eventId,
        type: "briefing_page",
        name: "Briefing",
        content: parseTemplateDocument({
          type: "doc",
          version: 1,
          content: [
            { type: "attendee_details", attrs: { showCustomFields: true } },
          ],
        }),
      })
      .returning();
    const attendee = await seedAttendee(f, "ada@example.com");

    const body = await send(f.owner.auth, briefing?.id ?? "", attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.sendAttendeeTemplateEmail.status).toBe(
      "UNSUPPORTED_TYPE",
    );
  });

  it("returns ATTENDEE_NOT_FOUND for an unknown attendee", async () => {
    const f = await seedAttendeeFixture(testApp);
    const tpl = await insertTemplate(f);

    const body = await send(f.owner.auth, tpl.id, randomUUID());
    expectNoGraphQLErrors(body);
    expect(body.data?.sendAttendeeTemplateEmail.status).toBe(
      "ATTENDEE_NOT_FOUND",
    );
  });

  it("forbids a member without event.templates.manage", async () => {
    const f = await seedAttendeeFixture(testApp);
    const tpl = await insertTemplate(f);
    const attendee = await seedAttendee(f, "ada@example.com");
    const viewer = await seedAttendeeViewer(testApp, f, "checkin_staff");

    const body = await send(viewer.auth, tpl.id, attendee.id);
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });
});
