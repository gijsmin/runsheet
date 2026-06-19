import type { Repositories } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import { buildMinimalCreateEventInput } from "@test/helpers/events";
import {
  type AuthHeaders,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";

const CREATE_EVENT = /* GraphQL */ `
  mutation CE($workspaceId: ID!, $input: CreateEventInput!) {
    createEvent(workspaceId: $workspaceId, input: $input) { id }
  }
`;

const UPDATE_EVENT = /* GraphQL */ `
  mutation UE($eventId: ID!, $input: UpdateEventInput!) {
    updateEvent(eventId: $eventId, input: $input) { id }
  }
`;

const DELETE_EVENT = /* GraphQL */ `
  mutation SE($eventId: ID!) {
    deleteEvent(eventId: $eventId) { id }
  }
`;

describeWithTestApp("event slug write path", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("createEvent without a slug derives a unique, non-reserved slug from the name", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Launch Party",
    });

    const row = await testApp.repos.events.findById(eventId);
    expect(row?.slug).toBe("launch-party");
  });

  it("createEvent derives -2, -3 suffixes when duplicate names collide in a workspace", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const slugs: Array<string | null> = [];
    for (let i = 0; i < 3; i++) {
      const eventId = await createEvent(testApp, me.auth, wsId, {
        name: "Summit",
      });
      const row = await testApp.repos.events.findById(eventId);
      slugs.push(row?.slug ?? null);
    }

    expect(slugs).toEqual(["summit", "summit-2", "summit-3"]);
  });

  it("createEvent fails with CONFLICT when every derived candidate is taken", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    // Soft-deleted rows occupy all 5 candidates without counting toward the plan limit.
    await seedSoftDeletedSlugs(testApp.repos, wsId, [
      "summit",
      "summit-2",
      "summit-3",
      "summit-4",
      "summit-5",
    ]);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildMinimalCreateEventInput({ name: "Summit" }),
      },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "CONFLICT");
  });

  it("createEvent with an explicit reserved slug is rejected with SLUG_RESERVED", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildMinimalCreateEventInput({
          name: "Reserved",
          slug: "new",
        }),
      },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "SLUG_RESERVED");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["slug"]);
  });

  it("createEvent with an explicit colliding slug is rejected with SLUG_TAKEN", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    await createEvent(testApp, me.auth, wsId, {
      name: "First",
      slug: "shared-slug",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildMinimalCreateEventInput({
          name: "Second",
          slug: "shared-slug",
        }),
      },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "SLUG_TAKEN");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["slug"]);
  });

  it("createEvent with a malformed explicit slug is rejected with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildMinimalCreateEventInput({
          name: "Bad",
          slug: "Not A Slug!",
        }),
      },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("updateEvent with only a name keeps the existing slug", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Original Name",
    });
    const original = await testApp.repos.events.findById(eventId);
    expect(original?.slug).toBe("original-name");

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { name: "Renamed" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);

    const after = await testApp.repos.events.findById(eventId);
    expect(after?.name).toBe("Renamed");
    expect(after?.slug).toBe("original-name");
  });

  it("updateEvent with an explicit slug equal to the current slug is a no-op", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Same Slug",
      slug: "same-slug",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { slug: "same-slug" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);

    const after = await testApp.repos.events.findById(eventId);
    expect(after?.slug).toBe("same-slug");
  });

  it("updateEvent with an explicit reserved slug is rejected with SLUG_RESERVED", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Updatable",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { slug: "new" } },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "SLUG_RESERVED");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["slug"]);
  });

  it("updateEvent changing the slug to a free value persists it", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Movable",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { slug: "moved-here" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);

    const found = await testApp.repos.events.findNonDeletedByWorkspaceAndSlug({
      workspaceId: wsId,
      slug: "moved-here",
    });
    expect(found?.id).toBe(eventId);
  });

  it("updateEvent with an explicit colliding slug is rejected with SLUG_TAKEN", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    await createEvent(testApp, me.auth, wsId, {
      name: "Taken",
      slug: "taken-slug",
    });
    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Mover",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { slug: "taken-slug" } },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "SLUG_TAKEN");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["slug"]);
  });

  it("updateEvent collides with a soft-deleted event's slug (SLUG_TAKEN)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const deletedId = await createEvent(testApp, me.auth, wsId, {
      name: "Doomed",
      slug: "ghost-slug",
    });
    const deleteBody = await postGraphQL({
      app: testApp.app,
      query: DELETE_EVENT,
      variables: { eventId: deletedId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(deleteBody);

    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Survivor",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { slug: "ghost-slug" } },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "SLUG_TAKEN");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["slug"]);
  });

  it("updateEvent never treats an event's own slug as a collision", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Self",
      slug: "self-slug",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: {
        eventId,
        input: { name: "Self Renamed", slug: "self-slug" },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);

    const after = await testApp.repos.events.findById(eventId);
    expect(after?.name).toBe("Self Renamed");
    expect(after?.slug).toBe("self-slug");
  });

  it("updateEvent with a malformed explicit slug is rejected with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createEvent(testApp, me.auth, wsId, {
      name: "Malformed Target",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { slug: "Bad Slug!" } },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });
});

async function createEvent(
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
  input: { name: string; slug?: string },
): Promise<string> {
  const body = await postGraphQL<{ createEvent: { id: string } }>({
    app: testApp.app,
    query: CREATE_EVENT,
    variables: {
      workspaceId,
      input: buildMinimalCreateEventInput(input),
    },
    headers: auth,
  });
  expectNoGraphQLErrors(body);
  const id = body.data?.createEvent.id;
  if (!id) throw new Error("createEvent helper failed");
  return id;
}

/** Seeds soft-deleted events occupying the given slugs (active-event count stays at zero). */
async function seedSoftDeletedSlugs(
  repos: Repositories,
  workspaceId: string,
  slugs: string[],
): Promise<void> {
  for (const slug of slugs) {
    const row = await repos.events.createIfSlugAvailable({
      workspaceId,
      name: slug,
      timezone: "Europe/Amsterdam",
      slug,
    });
    if (!row) throw new Error(`seedSoftDeletedSlugs: slug ${slug} unavailable`);
    await repos.events.setDeletedAt({ id: row.id, deletedAt: new Date() });
  }
}
