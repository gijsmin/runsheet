import { activityLog } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
  seedAttendeeViewer,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { assertSafeActivityMetadata } from "@/core/activity/metadata";

/**
 * issueAssignedItem(s) / undoIssueAssignedItem(s) coverage: single-issue rejects
 * ineligible rows while grouped issue skips them, issue_source = internal is
 * positively asserted, undo-issue clears issued_* and records issue_undone,
 * archived-event rejection (writes nothing), per-mutation item.issue permission,
 * orthogonality with check-in, isolation, and safe activity metadata.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const ISSUE = /* GraphQL */ `
  mutation Issue($assignedItemId: ID!) {
    issueAssignedItem(assignedItemId: $assignedItemId) {
      id assignedItems { id issuedAt issueSource issuedBy { id } }
    }
  }
`;
const ISSUE_MANY = /* GraphQL */ `
  mutation IssueMany(
    $assignedItemIds: [ID!]!
    $clientOperationId: String
  ) {
    issueAssignedItems(
      assignedItemIds: $assignedItemIds
      clientOperationId: $clientOperationId
    ) {
      id assignedItems { id issuedAt issueSource }
    }
  }
`;
const UNDO_ISSUE = /* GraphQL */ `
  mutation UndoIssue($assignedItemId: ID!) {
    undoIssueAssignedItem(assignedItemId: $assignedItemId) {
      id assignedItems { id issuedAt }
    }
  }
`;
const UNDO_ISSUE_MANY = /* GraphQL */ `
  mutation UndoIssueMany(
    $assignedItemIds: [ID!]!
    $clientOperationId: String
  ) {
    undoIssueAssignedItems(
      assignedItemIds: $assignedItemIds
      clientOperationId: $clientOperationId
    ) {
      id assignedItems { id issuedAt }
    }
  }
`;

describeWithTestApp("item-issuing mutations (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;
  let attendeeId: string;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
    attendeeId = await createAttendee();
  });

  const createAttendee = async (): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name: "Issuee",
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

  // Seeds one assigned-item row in a known status. Issuing is the unit under
  // test, so rows are seeded via the repo to get the exact created row id.
  const seedAssigned = (
    status: "pending" | "approved" | "declined" | "revoked" = "approved",
  ): Promise<string> =>
    testApp.repos.assignedItems
      .create({
        workspaceId: fixture.workspaceId,
        eventId: fixture.eventId,
        attendeeId,
        itemId: fixture.items.open.id,
        status,
      })
      .then((row) => row.id);

  const issue = (assignedItemId: string, headers = fixture.owner.auth) =>
    postGraphQL({
      app: testApp.app,
      query: ISSUE,
      variables: { assignedItemId },
      headers,
    });

  const issuedAtOf = async (id: string): Promise<Date | null> =>
    (await testApp.repos.assignedItems.findById(id))?.issuedAt ?? null;

  const issuedActivity = async () =>
    (
      await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(
          and(
            eq(activityLog.targetType, "attendee"),
            eq(activityLog.targetId, attendeeId),
          ),
        )
    ).filter((row) => row.type === "assigned_item.issued");

  it("issues an approved item with issue_source = internal and records safe activity", async () => {
    const id = await seedAssigned();
    const body = await postGraphQL<{
      issueAssignedItem: {
        assignedItems: Array<{
          id: string;
          issuedAt: string | null;
          issueSource: string | null;
          issuedBy: { id: string } | null;
        }>;
      };
    }>({
      app: testApp.app,
      query: ISSUE,
      variables: { assignedItemId: id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    const row = body.data?.issueAssignedItem.assignedItems.find(
      (r) => r.id === id,
    );
    expect(row?.issuedAt).not.toBeNull();
    expect(row?.issueSource).toBe("INTERNAL");
    expect(row?.issuedBy?.id).toBe(fixture.owner.id);

    const activity = await issuedActivity();
    expect(activity).toHaveLength(1);
    const md = (activity[0]?.metadata ?? {}) as Record<string, unknown>;
    expect(md.issue_source).toBe("internal");
    expect(md.assigned_item_id).toBe(id);
    expect(() => assertSafeActivityMetadata(md)).not.toThrow();
  });

  it("single-issue rejects an ineligible row and writes nothing", async () => {
    const pending = await seedAssigned("pending");
    expectGraphQLErrorCode(await issue(pending), "INVALID_INPUT");
    expect(await issuedAtOf(pending)).toBeNull();

    const approved = await seedAssigned();
    expectNoGraphQLErrors(await issue(approved));
    // Re-issuing an already-issued row is rejected (single-issue).
    expectGraphQLErrorCode(await issue(approved), "INVALID_INPUT");
  });

  it("grouped issue issues eligible rows and skips ineligible ones", async () => {
    const approved = await seedAssigned();
    const pending = await seedAssigned("pending");
    const preIssued = await seedAssigned();
    await testApp.repos.assignedItems.issueByIds({
      ids: [preIssued],
      issuedByActorType: "user",
      issuedByActorId: fixture.owner.id,
      issueSource: "internal",
    });
    const preIssuedAt = await issuedAtOf(preIssued);

    const body = await postGraphQL({
      app: testApp.app,
      query: ISSUE_MANY,
      variables: { assignedItemIds: [approved, pending, preIssued] },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);

    expect(await issuedAtOf(approved)).not.toBeNull(); // newly issued
    expect(await issuedAtOf(pending)).toBeNull(); // skipped (pending)
    // Skipped (already issued) — timestamp unchanged, not re-stamped.
    expect((await issuedAtOf(preIssued))?.getTime()).toBe(
      preIssuedAt?.getTime(),
    );
    // Only the newly-issued row records activity (the pre-issued row was issued
    // out-of-band via the repo and the pending row was skipped).
    expect(await issuedActivity()).toHaveLength(1);
  });

  it("undo-issue clears issued_* and records issue_undone; rejects a not-issued row", async () => {
    const id = await seedAssigned();
    expectNoGraphQLErrors(await issue(id));
    expect(await issuedAtOf(id)).not.toBeNull();

    const undo = await postGraphQL({
      app: testApp.app,
      query: UNDO_ISSUE,
      variables: { assignedItemId: id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(undo);
    const row = await testApp.repos.assignedItems.findById(id);
    expect(row?.issuedAt).toBeNull();
    expect(row?.issueSource).toBeNull();
    expect(row?.issuedByActorId).toBeNull();
    expect(
      (
        await testApp
          .getDb()
          .select()
          .from(activityLog)
          .where(
            and(
              eq(activityLog.targetType, "attendee"),
              eq(activityLog.targetId, attendeeId),
            ),
          )
      ).filter((r) => r.type === "assigned_item.issue_undone"),
    ).toHaveLength(1);

    // The row is no longer issued, so a second undo is rejected (single).
    expectGraphQLErrorCode(
      await postGraphQL({
        app: testApp.app,
        query: UNDO_ISSUE,
        variables: { assignedItemId: id },
        headers: fixture.owner.auth,
      }),
      "INVALID_INPUT",
    );
  });

  it("grouped undo-issue skips rows that are not issued", async () => {
    const issued = await seedAssigned();
    const notIssued = await seedAssigned();
    expectNoGraphQLErrors(await issue(issued));

    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: UNDO_ISSUE_MANY,
        variables: { assignedItemIds: [issued, notIssued] },
        headers: fixture.owner.auth,
      }),
    );
    expect(await issuedAtOf(issued)).toBeNull(); // reverted
    expect(await issuedAtOf(notIssued)).toBeNull(); // skipped (was never issued)
  });

  it("replays grouped issue exactly once after a later undo", async () => {
    const id = await seedAssigned();
    const variables = {
      assignedItemIds: [id],
      clientOperationId: "36b5cac3-8d4a-43b8-ae5b-4dd900a752d4",
    };

    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: ISSUE_MANY,
        variables,
        headers: fixture.owner.auth,
      }),
    );
    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: UNDO_ISSUE,
        variables: { assignedItemId: id },
        headers: fixture.owner.auth,
      }),
    );
    expect(await issuedAtOf(id)).toBeNull();

    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: ISSUE_MANY,
        variables,
        headers: fixture.owner.auth,
      }),
    );
    expect(await issuedAtOf(id)).toBeNull();
    expect(await issuedActivity()).toHaveLength(1);
  });

  it("replays grouped undo exactly once after a later issue", async () => {
    const id = await seedAssigned();
    expectNoGraphQLErrors(await issue(id));
    const variables = {
      assignedItemIds: [id],
      clientOperationId: "fd72b7ba-4e72-4637-9cb3-3f01aa55e557",
    };

    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: UNDO_ISSUE_MANY,
        variables,
        headers: fixture.owner.auth,
      }),
    );
    expectNoGraphQLErrors(await issue(id));
    expect(await issuedAtOf(id)).not.toBeNull();

    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: UNDO_ISSUE_MANY,
        variables,
        headers: fixture.owner.auth,
      }),
    );
    expect(await issuedAtOf(id)).not.toBeNull();
  });

  it("rejects issue and undo-issue on an archived event and writes nothing", async () => {
    const id = await seedAssigned();
    await testApp.repos.events.setStatus({
      id: fixture.eventId,
      status: "archived",
    });
    expectGraphQLErrorCode(await issue(id), "INVALID_INPUT");
    expect(await issuedAtOf(id)).toBeNull();
    expectGraphQLErrorCode(
      await postGraphQL({
        app: testApp.app,
        query: UNDO_ISSUE,
        variables: { assignedItemId: id },
        headers: fixture.owner.auth,
      }),
      "INVALID_INPUT",
    );
  });

  it("enforces item.issue (item_assigner FORBIDDEN, check-in staff allowed)", async () => {
    const id = await seedAssigned();
    const assigner = await seedAttendeeViewer(
      testApp,
      fixture,
      "item_assigner",
    );
    expectGraphQLErrorCode(await issue(id, assigner.auth), "FORBIDDEN");
    expect(await issuedAtOf(id)).toBeNull();

    const staff = await seedAttendeeViewer(testApp, fixture, "checkin_staff");
    expectNoGraphQLErrors(await issue(id, staff.auth));
    expect(await issuedAtOf(id)).not.toBeNull();
  });

  it("undo-issue never touches the check-in record (orthogonality)", async () => {
    const id = await seedAssigned();
    await testApp.repos.checkIns.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      attendeeId,
      checkedInByActorType: "user",
      checkedInByActorId: fixture.owner.id,
    });
    expectNoGraphQLErrors(await issue(id));
    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: UNDO_ISSUE,
        variables: { assignedItemId: id },
        headers: fixture.owner.auth,
      }),
    );
    const active =
      await testApp.repos.checkIns.findActiveByAttendeeId(attendeeId);
    expect(active).not.toBeNull();
  });

  it("isolates across workspaces (a foreign caller cannot issue)", async () => {
    const id = await seedAssigned();
    const other = await seedAttendeeFixture(testApp);
    expectGraphQLErrorCode(await issue(id, other.owner.auth), "FORBIDDEN");
    expect(await issuedAtOf(id)).toBeNull();
  });
});
