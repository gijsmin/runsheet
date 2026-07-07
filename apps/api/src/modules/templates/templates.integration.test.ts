import { randomUUID } from "node:crypto";
import { templates } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { parseTemplateDocument } from "@runsheet/validation";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { createGraphQLEvent } from "@test/helpers/events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";

const CREATE_TEMPLATE = /* GraphQL */ `
  mutation CreateTemplate($eventId: ID!, $input: CreateTemplateInput!) {
    createTemplate(eventId: $eventId, input: $input) {
      id
      name
      type
      subject
      status
      referencedByCount
    }
  }
`;

const UPDATE_TEMPLATE = /* GraphQL */ `
  mutation UpdateTemplate($templateId: ID!, $input: UpdateTemplateInput!) {
    updateTemplate(templateId: $templateId, input: $input) {
      id
      name
      type
      subject
      status
    }
  }
`;

const ARCHIVE_TEMPLATE = /* GraphQL */ `
  mutation ArchiveTemplate($templateId: ID!) {
    archiveTemplate(templateId: $templateId) { id status }
  }
`;

const RESTORE_TEMPLATE = /* GraphQL */ `
  mutation RestoreTemplate($templateId: ID!) {
    restoreTemplate(templateId: $templateId) { id status }
  }
`;

const TEMPLATE = /* GraphQL */ `
  query Template($id: ID!) {
    template(id: $id) { id name type subject status referencedByCount }
  }
`;

// Selects the heavy content/styleConfiguration through the by-id path.
const TEMPLATE_CONTENT = /* GraphQL */ `
  query TemplateContent($id: ID!) {
    template(id: $id) { id content styleConfiguration }
  }
`;

// Selects the heavy content/styleConfiguration through the list path
// (Event.templates), whose repo read omits those columns; the field resolvers
// must lazily hydrate them via the by-id loader.
const EVENT_TEMPLATES_CONTENT = /* GraphQL */ `
  query EventTemplatesContent($id: ID!) {
    event(id: $id) {
      templates { id name content styleConfiguration }
    }
  }
`;

const paragraph = (text: string) => ({
  type: "doc",
  version: 1,
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

const eventHeader = {
  type: "event_header",
  attrs: { showVenue: true },
};

const attendeeDetails = {
  type: "attendee_details",
  attrs: {},
};

// A briefing document that satisfies the enforced required blocks
// (event header + general information = the attendee_details block).
const briefingDoc = (text: string) => ({
  type: "doc",
  version: 1,
  content: [
    eventHeader,
    attendeeDetails,
    { type: "paragraph", content: [{ type: "text", text }] },
  ],
});

describeWithTestApp("template resolvers", (getTestApp) => {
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
  ) => {
    const body = await postGraphQL<{
      createTemplate: { id: string; type: string; status: string };
    }>({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: { eventId, input },
      headers: auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createTemplate;
  };

  it("creates, reads, updates, archives, and restores a template", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    const created = await createTemplate(me.auth, eventId, {
      name: "Arrival briefing",
      type: "BRIEFING_PAGE",
      content: briefingDoc("Welcome"),
    });
    expect(created).toMatchObject({
      type: "BRIEFING_PAGE",
      status: "ACTIVE",
      referencedByCount: 0,
    });

    const read = await postGraphQL<{ template: { id: string } | null }>({
      app: testApp.app,
      query: TEMPLATE,
      variables: { id: created?.id },
      headers: me.auth,
    });
    expectNoGraphQLErrors(read);
    expect(read.data?.template?.id).toBe(created?.id);

    const updated = await postGraphQL<{ updateTemplate: { name: string } }>({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: {
        templateId: created?.id,
        input: { name: "Updated briefing", content: briefingDoc("Updated") },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(updated);
    expect(updated.data?.updateTemplate.name).toBe("Updated briefing");

    const archived = await postGraphQL<{ archiveTemplate: { status: string } }>(
      {
        app: testApp.app,
        query: ARCHIVE_TEMPLATE,
        variables: { templateId: created?.id },
        headers: me.auth,
      },
    );
    expectNoGraphQLErrors(archived);
    expect(archived.data?.archiveTemplate.status).toBe("ARCHIVED");

    const restored = await postGraphQL<{ restoreTemplate: { status: string } }>(
      {
        app: testApp.app,
        query: RESTORE_TEMPLATE,
        variables: { templateId: created?.id },
        headers: me.auth,
      },
    );
    expectNoGraphQLErrors(restored);
    expect(restored.data?.restoreTemplate.status).toBe("ACTIVE");
  });

  it("rejects a duplicate (event, type, name)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    await createTemplate(me.auth, eventId, {
      name: "Briefing",
      type: "BRIEFING_PAGE",
    });

    const dup = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: { name: "briefing", type: "BRIEFING_PAGE" },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(dup, "CONFLICT");
  });

  it("rejects out-of-type blocks for the template type", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: {
          name: "Bad briefing",
          type: "BRIEFING_PAGE",
          // order_summary is removed and not allowed in briefing pages.
          content: {
            type: "doc",
            version: 1,
            content: [{ type: "order_summary", attrs: {} }],
          },
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects changing the template type (immutable after creation)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const template = await createTemplate(me.auth, eventId, {
      name: "Immutable type",
      type: "BRIEFING_PAGE",
    });

    // Changing the type is rejected even when the template is unreferenced.
    const change = await postGraphQL({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: { templateId: template?.id, input: { type: "ORDER_PAGE" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(change, "INVALID_INPUT");

    // Re-sending the SAME type alongside a real edit (as the dashboard does on
    // every save) is a no-op and succeeds.
    const same = await postGraphQL<{ updateTemplate: { name: string } }>({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: {
        templateId: template?.id,
        input: { type: "BRIEFING_PAGE", name: "Renamed briefing" },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(same);
    expect(same.data?.updateTemplate.name).toBe("Renamed briefing");
  });

  it("stores subject for email types, trims it, and normalizes non-email to null", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    // Email type: subject is stored, trimmed, and returned.
    const email = await postGraphQL<{
      createTemplate: { id: string; subject: string | null };
    }>({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: {
          name: "Welcome email",
          type: "ATTENDEE_EMAIL",
          subject: "  Welcome to the event  ",
        },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(email);
    expect(email.data?.createTemplate.subject).toBe("Welcome to the event");

    // Updating the subject on an email template persists.
    const updated = await postGraphQL<{
      updateTemplate: { subject: string | null };
    }>({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: {
        templateId: email.data?.createTemplate.id,
        input: { subject: "Updated subject" },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(updated);
    expect(updated.data?.updateTemplate.subject).toBe("Updated subject");

    // Non-email type: a supplied subject is normalized to null.
    const page = await postGraphQL<{
      createTemplate: { subject: string | null };
    }>({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: {
          name: "Briefing with subject",
          type: "BRIEFING_PAGE",
          subject: "ignored",
        },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(page);
    expect(page.data?.createTemplate.subject).toBeNull();
  });

  it("seeds the type's default document when no content is provided", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    const cases: Array<{ type: string; subject?: string }> = [
      { type: "BRIEFING_PAGE" },
      { type: "ATTENDEE_EMAIL", subject: "Hello" },
    ];
    for (const [i, c] of cases.entries()) {
      const created = await createTemplate(me.auth, eventId, {
        name: `Default ${c.type} ${i}`,
        type: c.type,
        ...(c.subject ? { subject: c.subject } : {}),
      });
      expect(created?.id).toBeTruthy();
    }
  });

  it("rejects order template creation until order rendering ships", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    for (const type of ["ORDER_PAGE", "ORDER_EMAIL"]) {
      const body = await postGraphQL({
        app: testApp.app,
        query: CREATE_TEMPLATE,
        variables: {
          eventId,
          input: {
            name: `Unsupported ${type}`,
            type,
            ...(type === "ORDER_EMAIL" ? { subject: "Order ready" } : {}),
          },
        },
        headers: me.auth,
      });
      expectGraphQLErrorCode(body, "INVALID_INPUT");
    }
  });

  it("enforces required blocks on create with explicit content", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    // briefing_page requires the general-information (attendee_details) block.
    const missing = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: {
          name: "Missing required",
          type: "BRIEFING_PAGE",
          content: paragraph("No general info"),
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(missing, "INVALID_INPUT");

    // The same content plus the required block is accepted.
    const ok = await createTemplate(me.auth, eventId, {
      name: "Has required",
      type: "BRIEFING_PAGE",
      content: briefingDoc("Welcome"),
    });
    expect(ok?.id).toBeTruthy();
  });

  it("rejects author-supplied action URLs on hybrid email buttons", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: {
          name: "Email with author URL",
          type: "ATTENDEE_EMAIL",
          subject: "Welcome",
          content: {
            type: "doc",
            version: 1,
            content: [
              { type: "paragraph" },
              {
                type: "email_button",
                attrs: {
                  label: "Confirm attendance",
                  style: "primary",
                  href: "https://example.test/confirm",
                },
              },
            ],
          },
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("validates provided content on update but not omitted content (legacy-safe)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    // Insert a briefing whose stored content predates the required-block rule,
    // directly (bypassing the create resolver's definition validation).
    const [legacy] = await testApp
      .getDb()
      .insert(templates)
      .values({
        workspaceId,
        eventId,
        type: "briefing_page",
        name: "Legacy briefing",
        content: parseTemplateDocument(paragraph("Legacy body")),
      })
      .returning();

    // A metadata-only update (no content) succeeds despite the stored content
    // missing the now-required block.
    const renamed = await postGraphQL<{ updateTemplate: { name: string } }>({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: {
        templateId: legacy?.id,
        input: { name: "Legacy briefing (renamed)" },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(renamed);
    expect(renamed.data?.updateTemplate.name).toBe("Legacy briefing (renamed)");

    // But an update that PROVIDES content is validated and fails when the
    // provided content omits the required block.
    const contentEdit = await postGraphQL({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: {
        templateId: legacy?.id,
        input: { content: paragraph("Still no general info") },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(contentEdit, "INVALID_INPUT");

    // Providing valid content succeeds.
    const fixed = await postGraphQL<{ updateTemplate: { id: string } }>({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: {
        templateId: legacy?.id,
        input: { content: briefingDoc("Now valid") },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(fixed);
  });

  it("requires a non-empty subject for email types and rejects blanks", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    // Create email without a subject → rejected.
    const noSubject = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: { name: "No subject email", type: "ATTENDEE_EMAIL" },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(noSubject, "INVALID_INPUT");

    // Whitespace-only subject is treated as empty → rejected.
    const whitespace = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: { name: "Whitespace", type: "ATTENDEE_EMAIL", subject: "   " },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(whitespace, "INVALID_INPUT");

    // A valid subject succeeds.
    const created = await createTemplate(me.auth, eventId, {
      name: "Valid email",
      type: "ATTENDEE_EMAIL",
      subject: "Welcome",
    });
    expect(created?.id).toBeTruthy();

    // Updating subject to blank or null is rejected.
    const blank = await postGraphQL({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: { templateId: created?.id, input: { subject: "  " } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(blank, "INVALID_INPUT");

    const nulled = await postGraphQL({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: { templateId: created?.id, input: { subject: null } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(nulled, "INVALID_INPUT");
  });

  it("rejects a template_media reference to a non-existent file", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId,
        input: {
          name: "With media",
          type: "BRIEFING_PAGE",
          content: {
            type: "doc",
            version: 1,
            content: [
              eventHeader,
              attendeeDetails,
              { type: "image", attrs: { fileId: randomUUID() } },
            ],
          },
        },
      },
      headers: me.auth,
    });
    // loadLinkableFile rejects an unknown / wrong-kind media reference.
    expect(body.errors?.length ?? 0).toBeGreaterThan(0);
  });

  it("resolves content/styleConfiguration through both the by-id and list paths", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    // Must satisfy the strict templateStyleConfigurationSchema on create.
    const style = {
      version: 1,
      pageBackground: "#F4F3EF",
      contentBackground: "#FFFFFF",
      accentColor: "#123456",
      textColor: "#1F2933",
      mutedTextColor: "#6B7280",
      borderColor: "#E5E7EB",
      contentWidth: 720,
      cardRadius: 12,
    };
    const create = await postGraphQL<{ createTemplate: { id: string } }>({
      app: testApp.app,
      query: /* GraphQL */ `
        mutation Create($eventId: ID!, $input: CreateTemplateInput!) {
          createTemplate(eventId: $eventId, input: $input) { id }
        }
      `,
      variables: {
        eventId,
        input: {
          name: "Briefing with content",
          type: "BRIEFING_PAGE",
          content: briefingDoc("Hydrated body"),
          styleConfiguration: style,
        },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(create);
    const templateId = create.data?.createTemplate.id;

    // By-id path: findById keeps the full row, so content is read off the
    // parent. The create resolver normalizes/expands the document, so this
    // round-tripped value (not the raw input) is the source of truth.
    const byId = await postGraphQL<{
      template: { content: unknown; styleConfiguration: unknown } | null;
    }>({
      app: testApp.app,
      query: TEMPLATE_CONTENT,
      variables: { id: templateId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(byId);
    const byIdContent = byId.data?.template?.content;
    // Non-null, and the marker paragraph we injected survived.
    expect(JSON.stringify(byIdContent)).toContain("Hydrated body");
    expect(byId.data?.template?.styleConfiguration).toEqual(style);

    // List path: Event.templates omits content/styleConfiguration in its repo
    // read; the field resolvers must lazily hydrate them via the by-id loader.
    // The list-path values must match the by-id path exactly.
    const list = await postGraphQL<{
      event: {
        templates: {
          id: string;
          content: unknown;
          styleConfiguration: unknown;
        }[];
      } | null;
    }>({
      app: testApp.app,
      query: EVENT_TEMPLATES_CONTENT,
      variables: { id: eventId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(list);
    const listed = list.data?.event?.templates.find((t) => t.id === templateId);
    expect(listed?.content).toEqual(byIdContent);
    expect(listed?.styleConfiguration).toEqual(style);
  });

  it("forbids writing a template on another workspace's event", async () => {
    const userA = await registerGraphQLUser(testApp.app);
    const workspaceA = await createGraphQLWorkspace(testApp.app, userA.auth);
    const eventA = await createEvent(testApp, userA.auth, workspaceA);

    const userB = await registerGraphQLUser(testApp.app);
    await createGraphQLWorkspace(testApp.app, userB.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId: eventA,
        input: { name: "Sneaky", type: "BRIEFING_PAGE" },
      },
      headers: userB.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");

    const read = await postGraphQL({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: {
        eventId: eventA,
        input: { name: "Sneaky 2", type: "BRIEFING_PAGE" },
      },
      headers: userB.auth,
    });
    expectGraphQLErrorCode(read, "FORBIDDEN");
  });
});

const createEvent = async (
  testApp: TestApp,
  headers: AuthHeaders,
  workspaceId: string,
): Promise<string> => {
  const event = await createGraphQLEvent(testApp.app, headers, {
    workspaceId,
    name: `Launch ${randomUUID()}`,
  });
  return event.id;
};
