import { roles } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import { createGraphQLEvent } from "@test/helpers/events";
import {
  type AuthHeaders,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { insertTestMembership } from "@test/helpers/workspaces";
import { beforeEach, expect, it } from "vitest";

const EVENT_BY_SLUG = /* GraphQL */ `
  query EBS($workspaceSlug: String!, $eventSlug: String!) {
    eventBySlug(workspaceSlug: $workspaceSlug, eventSlug: $eventSlug) {
      id
      slug
      name
    }
  }
`;

const DELETE_EVENT = /* GraphQL */ `
  mutation DE($eventId: ID!) {
    deleteEvent(eventId: $eventId) { id }
  }
`;

type EventBySlugResult = {
  eventBySlug: { id: string; slug: string; name: string } | null;
};

/** Resolves a workspace slug from its id. */
const workspaceSlugOf = async (testApp: TestApp, workspaceId: string) => {
  const row = await testApp.repos.workspaces.findById(workspaceId);
  if (!row) throw new Error(`workspace ${workspaceId} missing`);
  return row.slug;
};

/** Resolves an event's persisted slug from its id. */
const eventSlugOf = async (testApp: TestApp, eventId: string) => {
  const row = await testApp.repos.events.findById(eventId);
  if (!row) throw new Error(`event ${eventId} missing`);
  return row.slug;
};

const queryEventBySlug = (
  testApp: TestApp,
  auth: AuthHeaders,
  variables: { workspaceSlug: string; eventSlug: string },
) =>
  postGraphQL<EventBySlugResult>({
    app: testApp.app,
    query: EVENT_BY_SLUG,
    variables,
    headers: auth,
  });

describeWithTestApp("eventBySlug(workspaceSlug, eventSlug)", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("returns the event for a viewer with event.view", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth, "View");
    const workspaceSlug = await workspaceSlugOf(testApp, wsId);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Launch Party",
    });
    const eventSlug = await eventSlugOf(testApp, event.id);

    const body = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug,
      eventSlug,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.eventBySlug?.id).toBe(event.id);
    expect(body.data?.eventBySlug?.slug).toBe(eventSlug);
    expect(body.data?.eventBySlug?.name).toBe("Launch Party");
  });

  it("returns null for a missing event slug", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(
      testApp,
      owner.auth,
      "Missing",
    );
    const workspaceSlug = await workspaceSlugOf(testApp, wsId);

    const body = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug,
      eventSlug: "no-such-event",
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.eventBySlug).toBeNull();
  });

  it("returns null for an authenticated viewer lacking event.view", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth, "Forbid");
    const workspaceSlug = await workspaceSlugOf(testApp, wsId);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Secret Event",
    });
    const eventSlug = await eventSlugOf(testApp, event.id);

    // Workspace member with a role granting no permissions and no event membership.
    const db = testApp.getDb();
    const stranger = await registerGraphQLUser(testApp.app);
    const noViewRole = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "NoView",
        permissions: [],
      })
      .returning();
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: stranger.id,
      roleId: noViewRole[0]?.id ?? "",
    });

    const body = await queryEventBySlug(testApp, stranger.auth, {
      workspaceSlug,
      eventSlug,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.eventBySlug).toBeNull();
  });

  it("returns null for a soft-deleted event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(
      testApp,
      owner.auth,
      "Deleted",
    );
    const workspaceSlug = await workspaceSlugOf(testApp, wsId);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Doomed Event",
    });
    const eventSlug = await eventSlugOf(testApp, event.id);

    const deleteBody = await postGraphQL({
      app: testApp.app,
      query: DELETE_EVENT,
      variables: { eventId: event.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(deleteBody);

    const body = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug,
      eventSlug,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.eventBySlug).toBeNull();
  });

  it("resolves the correct event when the same slug exists in two workspaces", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsA = await createProGraphQLWorkspace(testApp, owner.auth, "Alpha");
    const wsB = await createProGraphQLWorkspace(testApp, owner.auth, "Bravo");
    const slugA = await workspaceSlugOf(testApp, wsA);
    const slugB = await workspaceSlugOf(testApp, wsB);

    const eventA = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsA,
      name: "Shared Name",
    });
    const eventB = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsB,
      name: "Shared Name",
    });
    const eventSlug = await eventSlugOf(testApp, eventA.id);
    // Slug derivation is per-workspace, so both workspaces yield the same slug.
    expect(await eventSlugOf(testApp, eventB.id)).toBe(eventSlug);

    const bodyA = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug: slugA,
      eventSlug,
    });
    const bodyB = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug: slugB,
      eventSlug,
    });

    expectNoGraphQLErrors(bodyA);
    expectNoGraphQLErrors(bodyB);
    expect(bodyA.data?.eventBySlug?.id).toBe(eventA.id);
    expect(bodyB.data?.eventBySlug?.id).toBe(eventB.id);
  });

  it("returns null when a slug exists only in another workspace (no cross-workspace leak)", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsA = await createProGraphQLWorkspace(testApp, owner.auth, "First");
    const wsB = await createProGraphQLWorkspace(testApp, owner.auth, "Second");
    const slugA = await workspaceSlugOf(testApp, wsA);

    const eventB = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsB,
      name: "Only In B",
    });
    const eventSlug = await eventSlugOf(testApp, eventB.id);

    // Same slug queried under workspace A, where it does not exist.
    const body = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug: slugA,
      eventSlug,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.eventBySlug).toBeNull();
  });

  it("is not-found-safe: missing, forbidden, soft-deleted, and cross-workspace are all null with no error", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth, "Safe");
    const otherWs = await createProGraphQLWorkspace(
      testApp,
      owner.auth,
      "Other",
    );
    const workspaceSlug = await workspaceSlugOf(testApp, wsId);

    const deleted = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Will Delete",
    });
    const deletedSlug = await eventSlugOf(testApp, deleted.id);
    const deleteBody = await postGraphQL({
      app: testApp.app,
      query: DELETE_EVENT,
      variables: { eventId: deleted.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(deleteBody);

    const inOther = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: otherWs,
      name: "Elsewhere",
    });
    const crossSlug = await eventSlugOf(testApp, inOther.id);

    // Forbidden setup: member of wsId with a no-permission role, no event membership.
    const db = testApp.getDb();
    const forbiddenEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Restricted",
    });
    const forbiddenSlug = await eventSlugOf(testApp, forbiddenEvent.id);
    const stranger = await registerGraphQLUser(testApp.app);
    const noViewRole = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "NoView",
        permissions: [],
      })
      .returning();
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: stranger.id,
      roleId: noViewRole[0]?.id ?? "",
    });

    const missing = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug,
      eventSlug: "no-such-event",
    });
    const softDeleted = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug,
      eventSlug: deletedSlug,
    });
    const crossWorkspace = await queryEventBySlug(testApp, owner.auth, {
      workspaceSlug,
      eventSlug: crossSlug,
    });
    const forbidden = await queryEventBySlug(testApp, stranger.auth, {
      workspaceSlug,
      eventSlug: forbiddenSlug,
    });

    for (const body of [missing, softDeleted, crossWorkspace, forbidden]) {
      expectNoGraphQLErrors(body);
      expect(body.data?.eventBySlug).toBeNull();
    }
  });
});
