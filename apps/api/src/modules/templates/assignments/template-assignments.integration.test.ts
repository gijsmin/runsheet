import { randomUUID } from "node:crypto";
import { seedSystemData } from "@runsheet/database/seed/system";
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
import { sql } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const SET_ASSIGNMENT = /* GraphQL */ `
  mutation SetTemplateAssignment($eventId: ID!, $input: SetTemplateAssignmentInput!) {
    setTemplateAssignment(eventId: $eventId, input: $input) {
      id
      mode
      templateType
      guestlist { id }
      template { id name }
    }
  }
`;

const CLEAR_ASSIGNMENT = /* GraphQL */ `
  mutation ClearTemplateAssignment(
    $eventId: ID!
    $templateType: TemplateType!
    $guestlistId: ID
  ) {
    clearTemplateAssignment(
      eventId: $eventId
      templateType: $templateType
      guestlistId: $guestlistId
    )
  }
`;

const LIST_ASSIGNMENTS = /* GraphQL */ `
  query TemplateAssignments($eventId: ID!, $templateType: TemplateType!) {
    templateAssignments(eventId: $eventId, templateType: $templateType) {
      id
      mode
      guestlist { id }
      template { id }
    }
  }
`;

const CREATE_TEMPLATE = /* GraphQL */ `
  mutation CreateTemplate($eventId: ID!, $input: CreateTemplateInput!) {
    createTemplate(eventId: $eventId, input: $input) { id name type }
  }
`;

const CREATE_GUESTLIST = /* GraphQL */ `
  mutation CreateGuestlist($eventId: ID!, $input: CreateGuestlistInput!) {
    createGuestlist(eventId: $eventId, input: $input) { id }
  }
`;

const ARCHIVE_TEMPLATE = /* GraphQL */ `
  mutation ArchiveTemplate($templateId: ID!) {
    archiveTemplate(templateId: $templateId) { id }
  }
`;

describeWithTestApp("template assignment resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  const setup = async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const event = await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId,
      name: `Launch ${randomUUID()}`,
    });
    return { me, workspaceId, eventId: event.id };
  };

  const createTemplate = async (
    auth: AuthHeaders,
    eventId: string,
    input: Record<string, unknown>,
  ) => {
    const body = await postGraphQL<{ createTemplate: { id: string } }>({
      app: testApp.app,
      query: CREATE_TEMPLATE,
      variables: { eventId, input },
      headers: auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createTemplate.id as string;
  };

  const createGuestlist = async (auth: AuthHeaders, eventId: string) => {
    const body = await postGraphQL<{ createGuestlist: { id: string } }>({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: { eventId, input: { name: `Crew ${randomUUID()}` } },
      headers: auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createGuestlist.id as string;
  };

  it("sets, lists, and clears a guestlist briefing assignment", async () => {
    const { me, eventId } = await setup();
    const templateId = await createTemplate(me.auth, eventId, {
      name: "Briefing",
      type: "BRIEFING_PAGE",
    });
    const guestlistId = await createGuestlist(me.auth, eventId);

    const set = await postGraphQL<{
      setTemplateAssignment: {
        mode: string;
        guestlist: { id: string };
        template: { id: string } | null;
      };
    }>({
      app: testApp.app,
      query: SET_ASSIGNMENT,
      variables: {
        eventId,
        input: { templateType: "BRIEFING_PAGE", guestlistId, templateId },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(set);
    expect(set.data?.setTemplateAssignment).toMatchObject({
      mode: "USE_TEMPLATE",
      guestlist: { id: guestlistId },
      template: { id: templateId },
    });

    // Activity recorded with the slot metadata (no secrets).
    const activity = await testApp.getDb().execute(sql`
      SELECT type FROM activity_log WHERE type = 'template.assignment_set'
    `);
    expect(activity.length).toBe(1);

    const list = await postGraphQL<{
      templateAssignments: { guestlist: { id: string } | null }[];
    }>({
      app: testApp.app,
      query: LIST_ASSIGNMENTS,
      variables: { eventId, templateType: "BRIEFING_PAGE" },
      headers: me.auth,
    });
    expectNoGraphQLErrors(list);
    expect(list.data?.templateAssignments).toHaveLength(1);

    const cleared = await postGraphQL<{ clearTemplateAssignment: boolean }>({
      app: testApp.app,
      query: CLEAR_ASSIGNMENT,
      variables: { eventId, templateType: "BRIEFING_PAGE", guestlistId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(cleared);
    expect(cleared.data?.clearTemplateAssignment).toBe(true);

    const after = await postGraphQL<{
      templateAssignments: unknown[];
    }>({
      app: testApp.app,
      query: LIST_ASSIGNMENTS,
      variables: { eventId, templateType: "BRIEFING_PAGE" },
      headers: me.auth,
    });
    expectNoGraphQLErrors(after);
    expect(after.data?.templateAssignments).toHaveLength(0);
  });

  it("sets a disabled opt-out when no template is provided", async () => {
    const { me, eventId } = await setup();
    const guestlistId = await createGuestlist(me.auth, eventId);

    const set = await postGraphQL<{
      setTemplateAssignment: { mode: string; template: unknown };
    }>({
      app: testApp.app,
      query: SET_ASSIGNMENT,
      variables: {
        eventId,
        input: { templateType: "BRIEFING_PAGE", guestlistId },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(set);
    expect(set.data?.setTemplateAssignment.mode).toBe("DISABLED");
    expect(set.data?.setTemplateAssignment.template).toBeNull();
  });

  it("rejects a segment assignment (0038C)", async () => {
    const { me, eventId } = await setup();
    const guestlistId = await createGuestlist(me.auth, eventId);

    const body = await postGraphQL({
      app: testApp.app,
      query: SET_ASSIGNMENT,
      variables: {
        eventId,
        input: {
          templateType: "BRIEFING_PAGE",
          guestlistId,
          segmentId: randomUUID(),
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects a non-briefing template", async () => {
    const { me, eventId } = await setup();
    const guestlistId = await createGuestlist(me.auth, eventId);
    const emailTemplate = await createTemplate(me.auth, eventId, {
      name: "Attendee email",
      type: "ATTENDEE_EMAIL",
      subject: "Hello",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: SET_ASSIGNMENT,
      variables: {
        eventId,
        input: {
          templateType: "BRIEFING_PAGE",
          guestlistId,
          templateId: emailTemplate,
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects a cross-event template", async () => {
    const { me, eventId } = await setup();
    const guestlistId = await createGuestlist(me.auth, eventId);
    // A second workspace/event avoids the per-workspace event plan limit.
    const workspaceB = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventB = await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId: workspaceB,
      name: `Other ${randomUUID()}`,
    });
    const otherTemplate = await createTemplate(me.auth, eventB.id, {
      name: "Other briefing",
      type: "BRIEFING_PAGE",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: SET_ASSIGNMENT,
      variables: {
        eventId,
        input: {
          templateType: "BRIEFING_PAGE",
          guestlistId,
          templateId: otherTemplate,
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects an archived template", async () => {
    const { me, eventId } = await setup();
    const guestlistId = await createGuestlist(me.auth, eventId);
    const templateId = await createTemplate(me.auth, eventId, {
      name: "Briefing",
      type: "BRIEFING_PAGE",
    });
    await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_TEMPLATE,
      variables: { templateId },
      headers: me.auth,
    }).then(expectNoGraphQLErrors);

    const body = await postGraphQL({
      app: testApp.app,
      query: SET_ASSIGNMENT,
      variables: {
        eventId,
        input: { templateType: "BRIEFING_PAGE", guestlistId, templateId },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("forbids managing assignments on another workspace's event", async () => {
    const { eventId } = await setup();
    const intruder = await registerGraphQLUser(testApp.app);
    await createGraphQLWorkspace(testApp.app, intruder.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: SET_ASSIGNMENT,
      variables: {
        eventId,
        input: { templateType: "BRIEFING_PAGE", guestlistId: randomUUID() },
      },
      headers: intruder.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });
});
