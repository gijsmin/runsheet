import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import { expectNoGraphQLErrors, postGraphQL } from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";

/**
 * Attendee read-path coverage. Proves:
 * `attendee(id)` returns a soft-deleted row to authorized viewers (restore/audit)
 * while `Event.attendees` hides soft-deleted rows unless `includeDeleted: true`;
 * and `AttendeeConnection.groupCounts` are facet counts that EXCLUDE the active
 * status filter (so every status group stays visible) while the rows connection
 * still applies `filter.status`.
 *
 * Repository-level facet/cursor behavior is already proven in
 * `packages/database/.../attendees.connection.repo.integration.test.ts`; this
 * suite asserts the GraphQL connection wiring.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id displayNumber }
  }
`;
const DECLINE = /* GraphQL */ `
  mutation Decline($id: ID!) { declineAttendee(attendeeId: $id) { id } }
`;
const DELETE = /* GraphQL */ `
  mutation Delete($id: ID!) { deleteAttendee(attendeeId: $id) { id } }
`;
const ATTENDEE = /* GraphQL */ `
  query A($id: ID!) { attendee(id: $id) { id status } }
`;
const ATTENDEE_BRIEFING_URL = /* GraphQL */ `
  query A($id: ID!) { attendee(id: $id) { id briefingUrl } }
`;
const EVENT_ATTENDEES = /* GraphQL */ `
  query EA($eventId: ID!, $filter: AttendeesFilter) {
    event(id: $eventId) {
      id
      attendees(first: 50, filter: $filter) {
        totalCount
        groupCounts { status count }
        edges { node { id status } }
      }
    }
  }
`;

type Connection = {
  totalCount: number;
  groupCounts: Array<{ status: string; count: number }>;
  edges: Array<{ node: { id: string; status: string } }>;
};

describeWithTestApp("attendee reads + groupCounts (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
  });

  const create = async (): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name: "Reader",
          customFieldValues: [
            { customFieldId: fixture.crewRequiredField.id, value: "B" },
          ],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createAttendee.id ?? "";
  };

  const mutate = (query: string, id: string) =>
    postGraphQL({
      app: testApp.app,
      query,
      variables: { id },
      headers: fixture.owner.auth,
    });

  const listAttendees = async (
    filter?: Record<string, unknown>,
  ): Promise<Connection> => {
    const body = await postGraphQL<{ event: { attendees: Connection } }>({
      app: testApp.app,
      query: EVENT_ATTENDEES,
      variables: { eventId: fixture.eventId, filter },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    const connection = body.data?.event.attendees;
    if (!connection) throw new Error("attendees connection missing");
    return connection;
  };

  it("returns a soft-deleted attendee from attendee(id) but hides it from Event.attendees", async () => {
    const id = await create();
    expectNoGraphQLErrors(await mutate(DELETE, id));

    // Direct lookup still hydrates the soft-deleted row for restore/audit.
    const direct = await postGraphQL<{ attendee: { id: string } | null }>({
      app: testApp.app,
      query: ATTENDEE,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(direct);
    expect(direct.data?.attendee?.id).toBe(id);

    // Default list excludes it.
    const def = await listAttendees();
    expect(def.edges.map((e) => e.node.id)).not.toContain(id);

    // includeDeleted brings it back.
    const withDeleted = await listAttendees({ includeDeleted: true });
    expect(withDeleted.edges.map((e) => e.node.id)).toContain(id);
  });

  it("returns the attendee briefing URL without exposing the raw access key field", async () => {
    const id = await create();
    const attendee = await testApp.repos.attendees.findById(id);
    if (!attendee?.accessKey)
      throw new Error("seeded attendee has no access key");

    const body = await postGraphQL<{
      attendee: { id: string; briefingUrl: string } | null;
    }>({
      app: testApp.app,
      query: ATTENDEE_BRIEFING_URL,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.attendee).toEqual({
      id,
      briefingUrl: `http://localhost:3401/b/${attendee.accessKey}`,
    });
  });

  it("groupCounts are facets that exclude the active status filter while edges respect it", async () => {
    const a1 = await create(); // approved
    const a2 = await create(); // approved
    const d1 = await create();
    expectNoGraphQLErrors(await mutate(DECLINE, d1)); // declined

    // No status filter: facet counts the whole event by status.
    const all = await listAttendees();
    const allCounts = new Map(all.groupCounts.map((g) => [g.status, g.count]));
    expect(allCounts.get("APPROVED")).toBe(2);
    expect(allCounts.get("DECLINED")).toBe(1);
    expect(all.totalCount).toBe(3);

    // Filtering by APPROVED narrows the ROWS to approved, but the facet counts
    // still report every status group (status is excluded from the facet).
    const approvedOnly = await listAttendees({ status: "APPROVED" });
    expect(approvedOnly.edges.map((e) => e.node.status)).toEqual([
      "APPROVED",
      "APPROVED",
    ]);
    expect(new Set(approvedOnly.edges.map((e) => e.node.id))).toEqual(
      new Set([a1, a2]),
    );
    const facetWhileApproved = new Map(
      approvedOnly.groupCounts.map((g) => [g.status, g.count]),
    );
    // The declined group is still counted even though no declined row is loaded.
    expect(facetWhileApproved.get("APPROVED")).toBe(2);
    expect(facetWhileApproved.get("DECLINED")).toBe(1);
  });

  it("orders rows by status group then display_number (pending -> approved -> declined)", async () => {
    const a = await create(); // approved, display 1
    const b = await create(); // approved, display 2
    const c = await create(); // approved, display 3
    expectNoGraphQLErrors(await mutate(DECLINE, a)); // a -> declined
    // b, c stay approved; a is declined. Expected order: approved (b, c), declined (a).
    const list = await listAttendees();
    expect(list.edges.map((e) => e.node.id)).toEqual([b, c, a]);
  });
});
