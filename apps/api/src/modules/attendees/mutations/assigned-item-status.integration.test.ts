import {
  activityLog,
  assignedItems as assignedItemsTable,
} from "@runsheet/database";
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

/**
 * Assigned-item approval lifecycle (approve/decline/revoke/restore). Batch
 * status mutations gated by `item.approve`; revoke is not a delete; restore
 * returns revoked rows to `pending`. Mirrors the assign/remove integration
 * setup.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const STATUS_MUTATIONS = {
  approve: /* GraphQL */ `
    mutation Approve($ids: [ID!]!, $clientOperationId: String) {
      approveAssignedItems(
        assignedItemIds: $ids
        clientOperationId: $clientOperationId
      ) {
        id assignedItems { id status }
      }
    }
  `,
  decline: /* GraphQL */ `
    mutation Decline($ids: [ID!]!, $clientOperationId: String) {
      declineAssignedItems(
        assignedItemIds: $ids
        clientOperationId: $clientOperationId
      ) {
        id assignedItems { id status }
      }
    }
  `,
  revoke: /* GraphQL */ `
    mutation Revoke($ids: [ID!]!, $clientOperationId: String) {
      revokeAssignedItems(
        assignedItemIds: $ids
        clientOperationId: $clientOperationId
      ) {
        id assignedItems { id status }
      }
    }
  `,
  restore: /* GraphQL */ `
    mutation Restore($ids: [ID!]!, $clientOperationId: String) {
      restoreAssignedItems(
        assignedItemIds: $ids
        clientOperationId: $clientOperationId
      ) {
        id assignedItems { id status }
      }
    }
  `,
} as const;

type AssignedRow = { id: string; status: string };

describeWithTestApp(
  "assigned-item status lifecycle (resolver)",
  (getTestApp) => {
    let testApp: TestApp;
    let fixture: AttendeeFixture;
    let crewAttendeeId: string;

    beforeEach(async () => {
      testApp = getTestApp();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
      fixture = await seedAttendeeFixture(testApp);
      crewAttendeeId = await createCrewAttendee();
    });

    const createCrewAttendee = async (): Promise<string> => {
      const body = await postGraphQL<{ createAttendee: { id: string } }>({
        app: testApp.app,
        query: CREATE,
        variables: {
          eventId: fixture.eventId,
          input: {
            guestlistId: fixture.crewGuestlist.id,
            name: "Assignee",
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

    const seedRow = (
      status: "pending" | "approved" | "declined" | "revoked",
      attendeeId = crewAttendeeId,
    ) =>
      testApp.repos.assignedItems.create({
        workspaceId: fixture.workspaceId,
        eventId: fixture.eventId,
        attendeeId,
        itemId: fixture.items.open.id,
        status,
        createdBy: fixture.owner.id,
      });

    const mutate = (
      mutation: keyof typeof STATUS_MUTATIONS,
      ids: string[],
      headers = fixture.owner.auth,
      clientOperationId?: string,
    ) =>
      postGraphQL<Record<string, { assignedItems: AssignedRow[] }>>({
        app: testApp.app,
        query: STATUS_MUTATIONS[mutation],
        variables: { ids, clientOperationId },
        headers,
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
            eq(activityLog.targetId, crewAttendeeId),
            eq(activityLog.type, type),
          ),
        );

    it("approves a pending row and bumps updated_at", async () => {
      const pending = await seedRow("pending");
      const body = await mutate("approve", [pending.id]);
      expectNoGraphQLErrors(body);
      expect(await statusOf(pending.id)).toBe("approved");

      const [row] = await testApp
        .getDb()
        .select()
        .from(assignedItemsTable)
        .where(eq(assignedItemsTable.id, pending.id));
      expect(row?.updatedAt.getTime()).toBeGreaterThanOrEqual(
        row?.createdAt.getTime() ?? 0,
      );
    });

    it("declines a row", async () => {
      const pending = await seedRow("pending");
      expectNoGraphQLErrors(await mutate("decline", [pending.id]));
      expect(await statusOf(pending.id)).toBe("declined");
    });

    it("revokes without deleting the row", async () => {
      const approved = await seedRow("approved");
      expectNoGraphQLErrors(await mutate("revoke", [approved.id]));
      const [row] = await testApp
        .getDb()
        .select()
        .from(assignedItemsTable)
        .where(eq(assignedItemsTable.id, approved.id));
      expect(row?.status).toBe("revoked");
      expect(row?.deletedAt).toBeNull();
    });

    it("restores a revoked row to pending review", async () => {
      const revoked = await seedRow("revoked");
      expectNoGraphQLErrors(await mutate("restore", [revoked.id]));
      expect(await statusOf(revoked.id)).toBe("pending");
    });

    it("writes one activity row per status transition", async () => {
      const pending = await seedRow("pending");
      expectNoGraphQLErrors(await mutate("approve", [pending.id]));
      const rows = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(
          and(
            eq(activityLog.targetType, "attendee"),
            eq(activityLog.targetId, crewAttendeeId),
          ),
        );
      expect(rows.some((r) => r.type === "assigned_item.approved")).toBe(true);
    });

    it("shares one group id across a batch and snapshots the item name", async () => {
      const a = await seedRow("pending");
      const b = await seedRow("pending");
      expectNoGraphQLErrors(await mutate("approve", [a.id, b.id]));

      const rows = await activityByType("assigned_item.approved");
      expect(rows).toHaveLength(2);
      const groupIds = new Set(
        rows.map((r) => (r.metadata as Record<string, unknown>).group_id),
      );
      expect(groupIds.size).toBe(1);
      expect([...groupIds][0]).toBeTruthy();
      for (const r of rows) {
        const md = r.metadata as Record<string, unknown>;
        expect(md.item_name).toBe("Wristband");
        expect(md.event_date_id).toBeNull();
        expect(md.event_date_label).toBeNull();
      }
    });

    it("snapshots the event-date label on a status change", async () => {
      const dateId = fixture.eventDates[0]?.id;
      const row = await testApp.repos.assignedItems.create({
        workspaceId: fixture.workspaceId,
        eventId: fixture.eventId,
        attendeeId: crewAttendeeId,
        itemId: fixture.items.dated.id,
        eventDateId: dateId,
        status: "approved",
        createdBy: fixture.owner.id,
      });
      expectNoGraphQLErrors(await mutate("revoke", [row.id]));

      const [recorded] = await activityByType("assigned_item.revoked");
      const md = recorded?.metadata as Record<string, unknown>;
      expect(md?.event_date_id).toBe(dateId);
      expect(md?.event_date_label).toBe("Day 1");
    });

    it("rejects an empty id list with INVALID_INPUT", async () => {
      expectGraphQLErrorCode(await mutate("approve", []), "INVALID_INPUT");
    });

    it("rejects ids spanning multiple attendees with INVALID_INPUT", async () => {
      const here = await seedRow("pending");
      const otherAttendeeId = await createCrewAttendee();
      const there = await seedRow("pending", otherAttendeeId);
      expectGraphQLErrorCode(
        await mutate("approve", [here.id, there.id]),
        "INVALID_INPUT",
      );
    });

    it("rejects a soft-deleted id with NOT_FOUND", async () => {
      const row = await seedRow("approved");
      await testApp.repos.assignedItems.softDelete({ id: row.id });
      expectGraphQLErrorCode(await mutate("approve", [row.id]), "NOT_FOUND");
    });

    it("forbids approval without the item.approve permission", async () => {
      const pending = await seedRow("pending");
      // item_assigner holds item.assign + item.view but NOT item.approve
      // (check-in staff now hold item.approve for "Approve & issue").
      const viewer = await seedAttendeeViewer(
        testApp,
        fixture,
        "item_assigner",
      );
      expectGraphQLErrorCode(
        await mutate("approve", [pending.id], viewer.auth),
        "FORBIDDEN",
      );
      // The status is unchanged after the forbidden attempt.
      expect(await statusOf(pending.id)).toBe("pending");
    });

    // --- WP-10 state machine + reactivation (declined/revoked -> approved
    // restores the SAME unit row, preserving its identity for future per-unit
    // credentials) + idempotent no-op activity. ---

    it("reactivates a declined row back to approved (same row id) and records activity", async () => {
      const declined = await seedRow("declined");
      const body = await mutate("approve", [declined.id]);
      expectNoGraphQLErrors(body);
      expect(await statusOf(declined.id)).toBe("approved");
      expect(await activityByType("assigned_item.approved")).toHaveLength(1);
    });

    it("reactivates a revoked row back to approved (same row id)", async () => {
      const revoked = await seedRow("revoked");
      const body = await mutate("approve", [revoked.id]);
      expectNoGraphQLErrors(body);
      expect(await statusOf(revoked.id)).toBe("approved");
    });

    it("replays approval exactly once after a later revoke", async () => {
      const pending = await seedRow("pending");
      const operationId = "4cc0faf6-0f81-47ff-9f2a-4a6705205069";
      expectNoGraphQLErrors(
        await mutate("approve", [pending.id], fixture.owner.auth, operationId),
      );
      expectNoGraphQLErrors(await mutate("revoke", [pending.id]));
      expect(await statusOf(pending.id)).toBe("revoked");

      expectNoGraphQLErrors(
        await mutate("approve", [pending.id], fixture.owner.auth, operationId),
      );
      expect(await statusOf(pending.id)).toBe("revoked");
      expect(await activityByType("assigned_item.approved")).toHaveLength(1);
    });

    it("replays a revoke exactly once after a later reactivation", async () => {
      const approved = await seedRow("approved");
      const operationId = "9d1c2b52-6a54-4f9e-8f9f-2f4f7a3b1c00";
      expectNoGraphQLErrors(
        await mutate("revoke", [approved.id], fixture.owner.auth, operationId),
      );
      expectNoGraphQLErrors(await mutate("approve", [approved.id]));
      expect(await statusOf(approved.id)).toBe("approved");

      // A lost-response retry of the original revoke must not undo the
      // later approval.
      expectNoGraphQLErrors(
        await mutate("revoke", [approved.id], fixture.owner.auth, operationId),
      );
      expect(await statusOf(approved.id)).toBe("approved");
      expect(await activityByType("assigned_item.revoked")).toHaveLength(1);
    });

    it("replays a restore exactly once after a later approval", async () => {
      const revoked = await seedRow("revoked");
      const operationId = "b7e6d1a0-3c2f-4d8e-9a1b-5c6d7e8f9a01";
      expectNoGraphQLErrors(
        await mutate("restore", [revoked.id], fixture.owner.auth, operationId),
      );
      expectNoGraphQLErrors(await mutate("approve", [revoked.id]));
      expect(await statusOf(revoked.id)).toBe("approved");

      expectNoGraphQLErrors(
        await mutate("restore", [revoked.id], fixture.owner.auth, operationId),
      );
      expect(await statusOf(revoked.id)).toBe("approved");
      expect(await activityByType("assigned_item.restored")).toHaveLength(1);
    });

    it("rejects an illegal approved -> declined transition (approved may only be revoked)", async () => {
      const approved = await seedRow("approved");
      expectGraphQLErrorCode(
        await mutate("decline", [approved.id]),
        "ASSIGNED_ITEM_INVALID_TRANSITION",
      );
      expect(await statusOf(approved.id)).toBe("approved");
    });

    it("rejects an illegal pending -> revoked transition (pending may only be approved or declined)", async () => {
      const pending = await seedRow("pending");
      expectGraphQLErrorCode(
        await mutate("revoke", [pending.id]),
        "ASSIGNED_ITEM_INVALID_TRANSITION",
      );
      expect(await statusOf(pending.id)).toBe("pending");
    });

    it("rejects revoking an issued copy (issued items are locked, 0035)", async () => {
      const approved = await seedRow("approved");
      await testApp
        .getDb()
        .update(assignedItemsTable)
        .set({ issuedAt: new Date() })
        .where(eq(assignedItemsTable.id, approved.id));
      expectGraphQLErrorCode(
        await mutate("revoke", [approved.id]),
        "ASSIGNED_ITEM_INVALID_TRANSITION",
      );
      expect(await statusOf(approved.id)).toBe("approved");
    });

    it("treats a no-op transition as idempotent: no status change, no activity", async () => {
      const approved = await seedRow("approved");
      expectNoGraphQLErrors(await mutate("approve", [approved.id]));
      expect(await statusOf(approved.id)).toBe("approved");
      // Re-approving an already-approved row writes no duplicate activity.
      expect(await activityByType("assigned_item.approved")).toHaveLength(0);
    });

    it("rejects the whole batch atomically when any row has an illegal source status", async () => {
      const pending = await seedRow("pending");
      const approved = await seedRow("approved");
      // pending->declined is legal, approved->declined is not: the batch is
      // rejected and nothing is written.
      expectGraphQLErrorCode(
        await mutate("decline", [pending.id, approved.id]),
        "ASSIGNED_ITEM_INVALID_TRANSITION",
      );
      expect(await statusOf(pending.id)).toBe("pending");
      expect(await statusOf(approved.id)).toBe("approved");
      expect(await activityByType("assigned_item.declined")).toHaveLength(0);
    });
  },
);
