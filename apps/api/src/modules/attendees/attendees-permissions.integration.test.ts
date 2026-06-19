import { seedSystemData } from "@runsheet/database/seed/system";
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
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { beforeEach, it } from "vitest";

/**
 * Permission + workspace/event isolation coverage (spec 0029 §Test Plan; Tasks
 * 06/07/08). Proves: every attendee query/mutation is rejected without the
 * required event-scoped key (FORBIDDEN); per-field reads (`remarks`/`related`/
 * assigned items/activity) need their own keys even when `attendee.view` is granted; the
 * ownership chain rejects cross-workspace/event access with FORBIDDEN (not a
 * NOT_FOUND/INVALID leak); and archived-event mutations are rejected.
 *
 * Permission model: the workspace `viewer` role grants only `workspace.view`, so
 * a seeded viewer's attendee permissions come solely from its event-membership
 * role — `none` (no keys), `checkin_staff` (`attendee.view` only), or
 * `event_manager` (every key).
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const ATTENDEE = /* GraphQL */ `
  query A($id: ID!) { attendee(id: $id) { id } }
`;
const ATTENDEE_REMARKS = /* GraphQL */ `
  query AN($id: ID!) { attendee(id: $id) { id remarks { id } } }
`;
const ATTENDEE_RELATED = /* GraphQL */ `
  query AR($id: ID!) { attendee(id: $id) { id relatedAttendees { id } } }
`;
const ATTENDEE_ASSIGNED_ITEMS = /* GraphQL */ `
  query AI($id: ID!) { attendee(id: $id) { id assignedItems { id } } }
`;
const ATTENDEE_ACTIVITY = /* GraphQL */ `
  query AA($id: ID!) { attendeeActivity(attendeeId: $id, first: 5) { totalCount } }
`;
const EVENT_ATTENDEES = /* GraphQL */ `
  query EA($eventId: ID!) {
    event(id: $eventId) {
      id
      attendees(first: 5) { totalCount edges { node { id } } }
    }
  }
`;
const CREATE_ROLE = /* GraphQL */ `
  mutation CreateRole($workspaceId: ID!, $input: CreateRoleInput!) {
    createRole(workspaceId: $workspaceId, input: $input) { id }
  }
`;
const GRANT_MEMBERSHIP = /* GraphQL */ `
  mutation Grant($input: GrantEventMembershipInput!) {
    grantEventMembership(input: $input) { id }
  }
`;

describeWithTestApp("attendee permissions + isolation", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;
  let attendeeId: string;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
    attendeeId = await createAttendee(fixture, "Perm Subject");
  });

  const createAttendee = async (
    f: AttendeeFixture,
    name: string,
  ): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: f.eventId,
        input: {
          guestlistId: f.crewGuestlist.id,
          name,
          customFieldValues: [
            { customFieldId: f.crewRequiredField.id, value: "B" },
          ],
        },
      },
      headers: f.owner.auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createAttendee.id ?? "";
  };

  const run = (
    query: string,
    variables: Record<string, unknown>,
    auth: AuthHeaders,
  ) => postGraphQL({ app: testApp.app, query, variables, headers: auth });

  it("rejects every attendee mutation for a viewer with no attendee keys (FORBIDDEN)", async () => {
    const viewer = await seedAttendeeViewer(testApp, fixture, "none");
    const mutations: Array<[string, Record<string, unknown>]> = [
      [
        CREATE,
        {
          eventId: fixture.eventId,
          input: { guestlistId: fixture.crewGuestlist.id, name: "Nope" },
        },
      ],
      [
        /* GraphQL */ "mutation M($id: ID!) { approveAttendee(attendeeId: $id) { id } }",
        { id: attendeeId },
      ],
      [
        /* GraphQL */ "mutation M($id: ID!) { declineAttendee(attendeeId: $id) { id } }",
        { id: attendeeId },
      ],
      [
        /* GraphQL */ "mutation M($id: ID!, $g: ID!) { changeAttendeeGuestlist(attendeeId: $id, guestlistId: $g) { id } }",
        { id: attendeeId, g: fixture.vipGuestlist.id },
      ],
      [
        /* GraphQL */ "mutation M($id: ID!) { deleteAttendee(attendeeId: $id) { id } }",
        { id: attendeeId },
      ],
      [
        /* GraphQL */ "mutation M($id: ID!, $i: CreateAttendeeRemarkInput!) { createAttendeeRemark(attendeeId: $id, input: $i) { id } }",
        { id: attendeeId, i: { body: "x" } },
      ],
      [
        /* GraphQL */ "mutation M($id: ID!, $r: ID!) { addRelatedAttendee(attendeeId: $id, input: { relatedAttendeeId: $r }) { id } }",
        { id: attendeeId, r: attendeeId },
      ],
      [
        /* GraphQL */ "mutation M($id: ID!, $it: ID!) { assignItem(attendeeId: $id, input: { itemId: $it }) { id } }",
        { id: attendeeId, it: fixture.items.open.id },
      ],
    ];
    for (const [query, variables] of mutations) {
      expectGraphQLErrorCode(
        await run(query, variables, viewer.auth),
        "FORBIDDEN",
      );
    }
  });

  it("rejects attendee reads for a viewer without attendee.view (FORBIDDEN)", async () => {
    const viewer = await seedAttendeeViewer(testApp, fixture, "none");
    expectGraphQLErrorCode(
      await run(ATTENDEE, { id: attendeeId }, viewer.auth),
      "FORBIDDEN",
    );
  });

  it("rejects Event.attendees for a viewer with event.view but not attendee.view (FORBIDDEN)", async () => {
    // Custom event role granting ONLY event.view isolates the Event.attendees ->
    // attendee.view gate: the event resolves but the attendees field rejects.
    const db = testApp.getDb();
    const viewer = await registerGraphQLUser(testApp.app);
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const membership = await insertTestMembership(db, {
      workspaceId: fixture.workspaceId,
      userId: viewer.id,
      roleId: workspaceViewerRole.id,
    });
    const roleBody = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: fixture.workspaceId,
        input: {
          scope: "EVENT",
          name: "Event View Only",
          permissionKeys: ["event.view"],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(roleBody);
    const grant = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: membership.id,
          roleId: roleBody.data?.createRole.id,
          eventId: fixture.eventId,
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(grant);

    // event(id) resolves (event.view granted) but the attendees field is denied.
    const body = await run(
      EVENT_ATTENDEES,
      { eventId: fixture.eventId },
      viewer.auth,
    );
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("allows attendee.view + assigned-items (item.view) but denies remarks/related/activity per-field for check-in staff", async () => {
    const viewer = await seedAttendeeViewer(testApp, fixture, "checkin_staff");

    // attendee.view succeeds.
    expectNoGraphQLErrors(await run(ATTENDEE, { id: attendeeId }, viewer.auth));
    // Check-in staff now holds item.view (0035), so assigned-items resolve.
    expectNoGraphQLErrors(
      await run(ATTENDEE_ASSIGNED_ITEMS, { id: attendeeId }, viewer.auth),
    );

    // remarks.view / related.view / activity.view are not granted by check-in staff.
    expectGraphQLErrorCode(
      await run(ATTENDEE_REMARKS, { id: attendeeId }, viewer.auth),
      "FORBIDDEN",
    );
    expectGraphQLErrorCode(
      await run(ATTENDEE_RELATED, { id: attendeeId }, viewer.auth),
      "FORBIDDEN",
    );
    expectGraphQLErrorCode(
      await run(ATTENDEE_ACTIVITY, { id: attendeeId }, viewer.auth),
      "FORBIDDEN",
    );
  });

  it("rejects attendeeActivity without attendee.view even when activity keys are present", async () => {
    const db = testApp.getDb();
    const viewer = await registerGraphQLUser(testApp.app);
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const membership = await insertTestMembership(db, {
      workspaceId: fixture.workspaceId,
      userId: viewer.id,
      roleId: workspaceViewerRole.id,
    });
    const roleBody = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: fixture.workspaceId,
        input: {
          scope: "EVENT",
          name: "Activity Without Attendee View",
          permissionKeys: [
            "event.view",
            "event.activity.view",
            "attendee.activity.view",
          ],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(roleBody);
    const grant = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: membership.id,
          roleId: roleBody.data?.createRole.id,
          eventId: fixture.eventId,
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(grant);

    expectGraphQLErrorCode(
      await run(ATTENDEE_ACTIVITY, { id: attendeeId }, viewer.auth),
      "FORBIDDEN",
    );
  });

  it("lets an event-manager viewer read remarks/related/assigned-items/activity", async () => {
    const viewer = await seedAttendeeViewer(testApp, fixture, "event_manager");
    expectNoGraphQLErrors(
      await run(ATTENDEE_REMARKS, { id: attendeeId }, viewer.auth),
    );
    expectNoGraphQLErrors(
      await run(ATTENDEE_RELATED, { id: attendeeId }, viewer.auth),
    );
    expectNoGraphQLErrors(
      await run(ATTENDEE_ASSIGNED_ITEMS, { id: attendeeId }, viewer.auth),
    );
    expectNoGraphQLErrors(
      await run(ATTENDEE_ACTIVITY, { id: attendeeId }, viewer.auth),
    );
  });

  it("isolates attendees across workspaces: a foreign owner is rejected (FORBIDDEN), not leaked", async () => {
    const other = await seedAttendeeFixture(testApp);

    // The other workspace's owner is authenticated but not a member of fixture's
    // workspace, so the ownership chain + event permission rejects with FORBIDDEN.
    expectGraphQLErrorCode(
      await run(ATTENDEE, { id: attendeeId }, other.owner.auth),
      "FORBIDDEN",
    );

    // A cross-workspace mutation likewise rejects with FORBIDDEN.
    expectGraphQLErrorCode(
      await run(
        /* GraphQL */ "mutation M($id: ID!) { approveAttendee(attendeeId: $id) { id } }",
        { id: attendeeId },
        other.owner.auth,
      ),
      "FORBIDDEN",
    );
  });

  it("rejects assigning a guestlist from another event to an attendee (INVALID_INPUT)", async () => {
    const other = await seedAttendeeFixture(testApp);
    const body = await run(
      /* GraphQL */ "mutation M($id: ID!, $g: ID!) { changeAttendeeGuestlist(attendeeId: $id, guestlistId: $g) { id } }",
      { id: attendeeId, g: other.crewGuestlist.id },
      fixture.owner.auth,
    );
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects mutations on an archived event (INVALID_INPUT)", async () => {
    await testApp.repos.events.setStatus({
      id: fixture.eventId,
      status: "archived",
      archivedAt: new Date(),
    });

    expectGraphQLErrorCode(
      await run(
        /* GraphQL */ "mutation M($id: ID!) { approveAttendee(attendeeId: $id) { id } }",
        { id: attendeeId },
        fixture.owner.auth,
      ),
      "INVALID_INPUT",
    );
    expectGraphQLErrorCode(
      await run(
        CREATE,
        {
          eventId: fixture.eventId,
          input: { guestlistId: fixture.crewGuestlist.id, name: "Archived" },
        },
        fixture.owner.auth,
      ),
      "INVALID_INPUT",
    );

    // Reads still succeed on an archived event for an authorized viewer.
    expectNoGraphQLErrors(
      await run(ATTENDEE, { id: attendeeId }, fixture.owner.auth),
    );
  });
});
