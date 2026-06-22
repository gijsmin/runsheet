import { randomUUID } from "node:crypto";
import { seedSystemData } from "@runsheet/database/seed/system";
import { type TestApp, describeWithTestApp } from "@test/helpers/app";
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
    template(id: $id) { id name type status referencedByCount }
  }
`;

const CREATE_GUESTLIST = /* GraphQL */ `
  mutation CreateGuestlist($eventId: ID!, $input: CreateGuestlistInput!) {
    createGuestlist(eventId: $eventId, input: $input) {
      id
      briefingTemplateId
    }
  }
`;

const UPDATE_GUESTLIST = /* GraphQL */ `
  mutation UpdateGuestlist($guestlistId: ID!, $input: UpdateGuestlistInput!) {
    updateGuestlist(guestlistId: $guestlistId, input: $input) {
      id
      briefingTemplateId
    }
  }
`;

const paragraph = (text: string) => ({
  type: "doc",
  version: 1,
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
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
      content: paragraph("Welcome"),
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
        input: { name: "Updated briefing", content: paragraph("Updated") },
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
          // order_summary is an order-only block, not allowed in briefing pages.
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

  it("blocks a type change while referenced by a guestlist", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const template = await createTemplate(me.auth, eventId, {
      name: "Referenced briefing",
      type: "BRIEFING_PAGE",
    });
    await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: {
        eventId,
        input: { name: "VIP", briefingTemplateId: template?.id },
      },
      headers: me.auth,
    }).then(expectNoGraphQLErrors);

    const change = await postGraphQL({
      app: testApp.app,
      query: UPDATE_TEMPLATE,
      variables: { templateId: template?.id, input: { type: "ORDER_PAGE" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(change, "INVALID_INPUT");
  });

  it("sets and clears a guestlist briefing template", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const template = await createTemplate(me.auth, eventId, {
      name: "Briefing",
      type: "BRIEFING_PAGE",
    });

    const created = await postGraphQL<{
      createGuestlist: { id: string; briefingTemplateId: string | null };
    }>({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: {
        eventId,
        input: { name: "Crew", briefingTemplateId: template?.id },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(created);
    expect(created.data?.createGuestlist.briefingTemplateId).toBe(template?.id);

    const cleared = await postGraphQL<{
      updateGuestlist: { briefingTemplateId: string | null };
    }>({
      app: testApp.app,
      query: UPDATE_GUESTLIST,
      variables: {
        guestlistId: created.data?.createGuestlist.id,
        input: { briefingTemplateId: null },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(cleared);
    expect(cleared.data?.updateGuestlist.briefingTemplateId).toBeNull();
  });

  it("rejects a non-briefing template as a guestlist briefing template", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const orderTemplate = await createTemplate(me.auth, eventId, {
      name: "Order page",
      type: "ORDER_PAGE",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: {
        eventId,
        input: { name: "VIP", briefingTemplateId: orderTemplate?.id },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects a cross-event template as a guestlist briefing template", async () => {
    const me = await registerGraphQLUser(testApp.app);
    // Separate workspaces avoid the per-workspace event plan limit while still
    // exercising the same-event briefing-template rule.
    const workspaceA = await createGraphQLWorkspace(testApp.app, me.auth);
    const workspaceB = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventA = await createEvent(testApp, me.auth, workspaceA);
    const eventB = await createEvent(testApp, me.auth, workspaceB);
    const templateA = await createTemplate(me.auth, eventA, {
      name: "Briefing A",
      type: "BRIEFING_PAGE",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: {
        eventId: eventB,
        input: { name: "VIP", briefingTemplateId: templateA?.id },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects an archived template as a guestlist briefing template", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const template = await createTemplate(me.auth, eventId, {
      name: "Briefing",
      type: "BRIEFING_PAGE",
    });
    await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_TEMPLATE,
      variables: { templateId: template?.id },
      headers: me.auth,
    }).then(expectNoGraphQLErrors);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: {
        eventId,
        input: { name: "VIP", briefingTemplateId: template?.id },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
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
            content: [{ type: "image", attrs: { fileId: randomUUID() } }],
          },
        },
      },
      headers: me.auth,
    });
    // loadLinkableFile rejects an unknown / wrong-kind media reference.
    expect(body.errors?.length ?? 0).toBeGreaterThan(0);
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
