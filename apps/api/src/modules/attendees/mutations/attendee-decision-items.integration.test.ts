import {
  activityLog,
  assignedItems as assignedItemsTable,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import { insertTestEventMembership } from "@test/helpers/events";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Combined attendee decision (`approveAttendee`/`declineAttendee` with
 * `includeItems`): one organiser decision resolves the attendee AND their
 * pending assigned items atomically. Covers the permission split
 * (`attendee.approve` vs `item.approve`), the reworked idempotency guard
 * (re-running still resolves pending items without duplicate attendee
 * activity), activity grouping, and that non-pending rows are never touched.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id status }
  }
`;
const APPROVE = /* GraphQL */ `
  mutation Approve($id: ID!, $includeItems: Boolean, $clientOperationId: String) {
    approveAttendee(attendeeId: $id, includeItems: $includeItems, clientOperationId: $clientOperationId) {
      id status assignedItems { id status }
    }
  }
`;
const DECLINE = /* GraphQL */ `
  mutation Decline($id: ID!, $includeItems: Boolean, $clientOperationId: String) {
    declineAttendee(attendeeId: $id, includeItems: $includeItems, clientOperationId: $clientOperationId) {
      id status assignedItems { id status }
    }
  }
`;

describeWithTestApp("combined attendee decision (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;
  let attendeeId: string;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
    attendeeId = await createPendingAttendee();
  });

  const createPendingAttendee = async (): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name: "Review Subject",
          customFieldValues: [
            { customFieldId: fixture.crewRequiredField.id, value: "R" },
          ],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    const id = body.data?.createAttendee.id ?? "";
    // Internal creates default to approved; force the review-queue state.
    await testApp.repos.attendees.update(id, {
      status: "pending",
      updatedBy: fixture.owner.id,
    });
    return id;
  };

  const seedRow = (status: "pending" | "approved" | "declined" | "revoked") =>
    testApp.repos.assignedItems.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      attendeeId,
      itemId: fixture.items.open.id,
      status,
      createdBy: fixture.owner.id,
    });

  const statusOf = async (id: string): Promise<string | undefined> => {
    const [row] = await testApp
      .getDb()
      .select()
      .from(assignedItemsTable)
      .where(eq(assignedItemsTable.id, id));
    return row?.status;
  };

  const activityByType = (type: string) =>
    testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetType, "attendee"),
          eq(activityLog.targetId, attendeeId),
          eq(activityLog.type, type),
        ),
      );

  const mutate = (
    query: string,
    variables: {
      id: string;
      includeItems?: boolean;
      clientOperationId?: string;
    },
    headers = fixture.owner.auth,
  ) =>
    postGraphQL<
      Record<
        string,
        { status: string; assignedItems: { id: string; status: string }[] }
      >
    >({ app: testApp.app, query, variables, headers });

  it("approves the attendee and all pending items in one decision, with grouped activity", async () => {
    const pendingA = await seedRow("pending");
    const pendingB = await seedRow("pending");
    const declined = await seedRow("declined");
    const revoked = await seedRow("revoked");

    const body = await mutate(APPROVE, { id: attendeeId, includeItems: true });
    expectNoGraphQLErrors(body);
    expect(body.data?.approveAttendee?.status).toBe("APPROVED");

    expect(await statusOf(pendingA.id)).toBe("approved");
    expect(await statusOf(pendingB.id)).toBe("approved");
    // Non-pending rows are never touched by the combined decision.
    expect(await statusOf(declined.id)).toBe("declined");
    expect(await statusOf(revoked.id)).toBe("revoked");

    expect(await activityByType("attendee.approved")).toHaveLength(1);
    const itemRows = await activityByType("assigned_item.approved");
    expect(itemRows).toHaveLength(2);
    // One review decision → one shared group id across the item rows.
    const groupIds = new Set(
      itemRows.map(
        (row) => (row.metadata as { group_id?: string } | null)?.group_id,
      ),
    );
    expect(groupIds.size).toBe(1);
    expect([...groupIds][0]).toBeTruthy();
  });

  it("leaves items pending when includeItems is omitted (existing behavior)", async () => {
    const pending = await seedRow("pending");

    const body = await mutate(APPROVE, { id: attendeeId });
    expectNoGraphQLErrors(body);
    expect(body.data?.approveAttendee?.status).toBe("APPROVED");

    expect(await statusOf(pending.id)).toBe("pending");
    expect(await activityByType("assigned_item.approved")).toHaveLength(0);
  });

  it("re-approving an approved attendee still resolves pending items without duplicate attendee activity", async () => {
    const first = await mutate(APPROVE, { id: attendeeId });
    expectNoGraphQLErrors(first);
    // A pending item request arrives after the attendee was approved.
    const latePending = await seedRow("pending");

    const again = await mutate(APPROVE, { id: attendeeId, includeItems: true });
    expectNoGraphQLErrors(again);
    expect(again.data?.approveAttendee?.status).toBe("APPROVED");

    expect(await statusOf(latePending.id)).toBe("approved");
    // The attendee transition happened once — no duplicate on the re-run.
    expect(await activityByType("attendee.approved")).toHaveLength(1);
    expect(await activityByType("assigned_item.approved")).toHaveLength(1);
  });

  it("replays one decision without resolving items that became pending later", async () => {
    const originalPending = await seedRow("pending");
    const variables = {
      id: attendeeId,
      includeItems: true,
      clientOperationId: "77777777-7777-4777-8777-777777777777",
    };

    expectNoGraphQLErrors(await mutate(APPROVE, variables));
    const laterPending = await seedRow("pending");
    expectNoGraphQLErrors(await mutate(APPROVE, variables));

    expect(await statusOf(originalPending.id)).toBe("approved");
    expect(await statusOf(laterPending.id)).toBe("pending");
    expect(await activityByType("attendee.approved")).toHaveLength(1);
    expect(await activityByType("assigned_item.approved")).toHaveLength(1);
  });

  it("approve with includeItems and zero pending items is a clean attendee-only success", async () => {
    const approved = await seedRow("approved");

    const body = await mutate(APPROVE, { id: attendeeId, includeItems: true });
    expectNoGraphQLErrors(body);
    expect(body.data?.approveAttendee?.status).toBe("APPROVED");

    expect(await statusOf(approved.id)).toBe("approved");
    expect(await activityByType("assigned_item.approved")).toHaveLength(0);
  });

  it("declines the attendee and pending items together; approved and issued rows are untouched", async () => {
    const pending = await seedRow("pending");
    const approved = await seedRow("approved");
    const issued = await seedRow("approved");
    await testApp.repos.assignedItems.issueByIds({
      ids: [issued.id],
      issuedByActorType: "user",
      issuedByActorId: fixture.owner.id,
      issueSource: "internal",
    });

    const body = await mutate(DECLINE, { id: attendeeId, includeItems: true });
    expectNoGraphQLErrors(body);
    expect(body.data?.declineAttendee?.status).toBe("DECLINED");

    expect(await statusOf(pending.id)).toBe("declined");
    expect(await statusOf(approved.id)).toBe("approved");
    expect(await statusOf(issued.id)).toBe("approved");
    const [issuedRow] = await testApp
      .getDb()
      .select()
      .from(assignedItemsTable)
      .where(eq(assignedItemsTable.id, issued.id));
    expect(issuedRow?.issuedAt).not.toBeNull();

    expect(await activityByType("attendee.declined")).toHaveLength(1);
    expect(await activityByType("assigned_item.declined")).toHaveLength(1);
  });

  it("rejects includeItems without item.approve (fail closed, no writes); attendee-only succeeds", async () => {
    const pending = await seedRow("pending");

    // No system role has attendee.approve without item.approve — seed a
    // custom event role reproducing that split.
    const db = testApp.getDb();
    const reviewer = await registerGraphQLUser(testApp.app);
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const membership = await insertTestMembership(db, {
      workspaceId: fixture.workspaceId,
      userId: reviewer.id,
      roleId: workspaceViewerRole.id,
    });
    const role = await testApp.repos.roles.createCustom({
      workspaceId: fixture.workspaceId,
      scope: "event",
      name: "Attendee approver without item approve",
      // `item.view` lets the response's assignedItems selection resolve; the
      // split under test is only the missing `item.approve`.
      permissions: [
        "event.view",
        "attendee.view",
        "attendee.approve",
        "attendee.decline",
        "item.view",
      ],
    });
    await insertTestEventMembership(db, {
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      workspaceMembershipId: membership.id,
      roleId: role.id,
      createdBy: fixture.owner.id,
    });

    const rejected = await mutate(
      APPROVE,
      { id: attendeeId, includeItems: true },
      reviewer.auth,
    );
    expectGraphQLErrorCode(rejected, "FORBIDDEN");
    // Fail closed: neither the attendee nor the item changed.
    const [attendeeRow] = await testApp
      .getDb()
      .select()
      .from(assignedItemsTable)
      .where(eq(assignedItemsTable.id, pending.id));
    expect(attendeeRow?.status).toBe("pending");
    expect(await activityByType("attendee.approved")).toHaveLength(0);

    const attendeeOnly = await mutate(
      APPROVE,
      { id: attendeeId, includeItems: false },
      reviewer.auth,
    );
    expectNoGraphQLErrors(attendeeOnly);
    expect(attendeeOnly.data?.approveAttendee?.status).toBe("APPROVED");
    expect(await statusOf(pending.id)).toBe("pending");
  });
});
