import { randomUUID } from "node:crypto";
import { templates } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { parseTemplateDocument } from "@runsheet/validation";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  type AuthHeaders,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";

const CREATE_TEMPLATE = /* GraphQL */ `
  mutation CreateTemplate($eventId: ID!, $input: CreateTemplateInput!) {
    createTemplate(eventId: $eventId, input: $input) { id }
  }
`;

const TEMPLATE_PREVIEW = /* GraphQL */ `
  query TemplatePreview($templateId: ID!, $attendeeId: ID!) {
    templatePreview(templateId: $templateId, attendeeId: $attendeeId) {
      status
      message
      model
      subject
    }
  }
`;

const eventHeader = {
  type: "event_header",
  attrs: { showVenue: true },
};
const attendeeDetails = {
  type: "attendee_details",
  attrs: { showCustomFields: true },
};
const briefingDoc = {
  type: "doc",
  version: 1,
  content: [
    eventHeader,
    attendeeDetails,
    { type: "paragraph", content: [{ type: "text", text: "Welcome" }] },
  ],
};

describeWithTestApp("templatePreview (preview as attendee)", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  const createTemplate = async (
    auth: AuthHeaders,
    eventId: string,
    input: Record<string, unknown>,
  ): Promise<string> => {
    const body = await postGraphQL<{ createTemplate: { id: string } }>({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: { eventId, input },
      headers: auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createTemplate.id ?? "";
  };

  const seedAttendee = (f: AttendeeFixture) =>
    testApp.repos.attendees.create({
      workspaceId: f.workspaceId,
      eventId: f.eventId,
      guestlistId: f.crewGuestlist.id,
      displayNumber: 1,
      name: "Ada Lovelace",
      status: "approved",
      source: "internal",
      createdBy: f.owner.id,
      updatedBy: f.owner.id,
    });

  const preview = (auth: AuthHeaders, templateId: string, attendeeId: string) =>
    postGraphQL<{
      templatePreview: {
        status: string;
        message: string | null;
        model: unknown;
        subject: string | null;
      };
    }>({
      app: testApp.app,
      query: TEMPLATE_PREVIEW,
      variables: { templateId, attendeeId },
      headers: auth,
    });

  it("renders a briefing template for a selected attendee (OK + model)", async () => {
    const f = await seedAttendeeFixture(testApp);
    const templateId = await createTemplate(f.owner.auth, f.eventId, {
      name: "Briefing",
      type: "BRIEFING_PAGE",
      content: briefingDoc,
    });
    const attendee = await seedAttendee(f);

    const body = await preview(f.owner.auth, templateId, attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.templatePreview.status).toBe("OK");
    expect(body.data?.templatePreview.model).toBeTruthy();
  });

  it("returns ATTENDEE_NOT_FOUND for an unknown attendee", async () => {
    const f = await seedAttendeeFixture(testApp);
    const templateId = await createTemplate(f.owner.auth, f.eventId, {
      name: "Briefing",
      type: "BRIEFING_PAGE",
      content: briefingDoc,
    });

    const body = await preview(f.owner.auth, templateId, randomUUID());
    expectNoGraphQLErrors(body);
    expect(body.data?.templatePreview.status).toBe("ATTENDEE_NOT_FOUND");
    expect(body.data?.templatePreview.model).toBeNull();
  });

  it("renders an attendee email for a selected attendee (OK + resolved subject)", async () => {
    const f = await seedAttendeeFixture(testApp);
    // No content → create seeds the attendee_email default doc (incl. the
    // required email action button).
    const templateId = await createTemplate(f.owner.auth, f.eventId, {
      name: "Email",
      type: "ATTENDEE_EMAIL",
      subject: "Welcome {{ attendee.firstName }}",
    });
    const attendee = await seedAttendee(f);

    const body = await preview(f.owner.auth, templateId, attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.templatePreview.status).toBe("OK");
    expect(body.data?.templatePreview.model).toBeTruthy();
    expect(body.data?.templatePreview.subject).toBe("Welcome Ada");
  });

  it("returns MISSING_SUBJECT for an email template with no subject", async () => {
    const f = await seedAttendeeFixture(testApp);
    // Insert directly (the create mutation enforces a subject for email types).
    const [email] = await testApp
      .getDb()
      .insert(templates)
      .values({
        workspaceId: f.workspaceId,
        eventId: f.eventId,
        type: "attendee_email",
        name: "Subjectless email",
        content: parseTemplateDocument({
          type: "doc",
          version: 1,
          content: [
            { type: "paragraph" },
            {
              type: "email_button",
              attrs: { label: "Confirm attendance", style: "primary" },
            },
          ],
        }),
      })
      .returning();
    const attendee = await seedAttendee(f);

    const body = await preview(f.owner.auth, email?.id ?? "", attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.templatePreview.status).toBe("MISSING_SUBJECT");
  });

  it("rejects previewing an order template (unsupported until order rendering ships)", async () => {
    const f = await seedAttendeeFixture(testApp);
    const [order] = await testApp
      .getDb()
      .insert(templates)
      .values({
        workspaceId: f.workspaceId,
        eventId: f.eventId,
        type: "order_page",
        name: "Order worksheet",
        content: parseTemplateDocument({
          type: "doc",
          version: 1,
          content: [{ type: "paragraph" }],
        }),
      })
      .returning();
    const attendee = await seedAttendee(f);

    const body = await preview(f.owner.auth, order?.id ?? "", attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.templatePreview.status).toBe("UNSUPPORTED_TYPE");
  });

  it("returns MISSING_REQUIRED_BLOCK for a legacy briefing missing the required block", async () => {
    const f = await seedAttendeeFixture(testApp);
    // Insert a briefing whose stored content predates the required-block rule.
    const [legacy] = await testApp
      .getDb()
      .insert(templates)
      .values({
        workspaceId: f.workspaceId,
        eventId: f.eventId,
        type: "briefing_page",
        name: "Legacy briefing",
        content: parseTemplateDocument({
          type: "doc",
          version: 1,
          content: [{ type: "paragraph" }],
        }),
      })
      .returning();
    const attendee = await seedAttendee(f);

    const body = await preview(f.owner.auth, legacy?.id ?? "", attendee.id);
    expectNoGraphQLErrors(body);
    expect(body.data?.templatePreview.status).toBe("MISSING_REQUIRED_BLOCK");
  });
});
