import { randomUUID } from "node:crypto";
import { createRepositories, type Repositories } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { createGraphQLEvent } from "@test/helpers/events";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";

const APPROVE_REQUESTS = /* GraphQL */ `
  mutation ApproveOrderItemRequests($orderId: ID!, $assignedItemIds: [ID!]!) {
    approveOrderItemRequests(orderId: $orderId, assignedItemIds: $assignedItemIds) { id }
  }
`;
const DECLINE_REQUESTS = /* GraphQL */ `
  mutation DeclineOrderItemRequests($orderId: ID!, $assignedItemIds: [ID!]!, $reviewNote: String) {
    declineOrderItemRequests(orderId: $orderId, assignedItemIds: $assignedItemIds, reviewNote: $reviewNote) { id }
  }
`;
const REVOKE_REQUESTS = /* GraphQL */ `
  mutation RevokeOrderItemRequests($orderId: ID!, $assignedItemIds: [ID!]!) {
    revokeOrderItemRequests(orderId: $orderId, assignedItemIds: $assignedItemIds) { id }
  }
`;
const RESTORE_REQUESTS = /* GraphQL */ `
  mutation RestoreOrderItemRequests($orderId: ID!, $assignedItemIds: [ID!]!) {
    restoreOrderItemRequests(orderId: $orderId, assignedItemIds: $assignedItemIds) { id }
  }
`;
const DECLINE_ATTENDEE = /* GraphQL */ `
  mutation DeclineAttendee($attendeeId: ID!, $reviewNote: String) {
    declineAttendee(attendeeId: $attendeeId, reviewNote: $reviewNote) { id status reviewNote }
  }
`;
const APPROVE_ATTENDEE = /* GraphQL */ `
  mutation ApproveAttendee($attendeeId: ID!) {
    approveAttendee(attendeeId: $attendeeId) { id status reviewNote }
  }
`;
const DECLINE_ASSIGNED_ITEMS = /* GraphQL */ `
  mutation DeclineAssignedItems($assignedItemIds: [ID!]!, $reviewNote: String) {
    declineAssignedItems(assignedItemIds: $assignedItemIds, reviewNote: $reviewNote) { id }
  }
`;

describeWithTestApp(
  "order review machinery (spec 0032 task 06)",
  (getTestApp) => {
    let testApp: TestApp;
    let repos: Repositories;

    beforeEach(async () => {
      testApp = getTestApp();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
      repos = createRepositories(testApp.getDb());
    });

    const scaffold = async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const event = await createGraphQLEvent(testApp.app, me.auth, {
        workspaceId,
      });
      const eventId = event.id;
      const partner = await repos.partners.create({
        workspaceId,
        name: "Bella Foods",
        type: "supplier",
      });
      const guestlist = await repos.guestlists.create({
        workspaceId,
        eventId,
        name: "Vendors",
        slug: `vendors-${randomUUID()}`,
        codePrefix: "VND",
        sortOrder: 0,
      });
      const item = await repos.items.create({
        workspaceId,
        eventId,
        name: "Power drop — 16A",
        category: "logistics",
        appliesToMode: "not_date_specific",
        assignmentScope: "attendees_and_orders",
      });
      const order = await repos.orders.create({
        workspaceId,
        eventId,
        partnerId: partner.id,
        displayNumber: 1,
      });
      await repos.orders.update(order.id, { status: "submitted" });
      await repos.orderItemAllocations.create({
        workspaceId,
        eventId,
        orderId: order.id,
        itemId: item.id,
        scope: "order",
        limit: 2,
      });
      const attendee = await repos.attendees.create({
        workspaceId,
        eventId,
        guestlistId: guestlist.id,
        displayNumber: 1,
        name: "Vera Vendor",
        orderId: order.id,
        source: "order_portal",
        status: "pending",
      });
      return {
        auth: me.auth,
        workspaceId,
        eventId,
        guestlistId: guestlist.id,
        itemId: item.id,
        orderId: order.id,
        attendeeId: attendee.id,
      };
    };

    type S = Awaited<ReturnType<typeof scaffold>>;

    const createOrderRow = (
      s: S,
      args: { scope: "attendee" | "order"; status?: "pending" | "approved" },
    ) =>
      repos.assignedItems.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        ...(args.scope === "attendee" ? { attendeeId: s.attendeeId } : {}),
        orderId: s.orderId,
        scope: args.scope,
        itemId: s.itemId,
        status: args.status ?? "pending",
      });

    it("runs order-scoped rows through the standard transitions with notes and note clearing", async () => {
      const s = await scaffold();
      const row = await createOrderRow(s, { scope: "order" });

      // pending → declined with a note.
      const declined = await postGraphQL({
        app: testApp.app,
        query: DECLINE_REQUESTS,
        variables: {
          orderId: s.orderId,
          assignedItemIds: [row.id],
          reviewNote: "only 1 vehicle allowed on site — reduced",
        },
        headers: s.auth,
      });
      expectNoGraphQLErrors(declined);
      let stored = await repos.assignedItems.findById(row.id);
      expect(stored?.status).toBe("declined");
      expect(stored?.reviewNote).toBe(
        "only 1 vehicle allowed on site — reduced",
      );

      // declined → approved (reactivation) clears the current note.
      const approved = await postGraphQL({
        app: testApp.app,
        query: APPROVE_REQUESTS,
        variables: { orderId: s.orderId, assignedItemIds: [row.id] },
        headers: s.auth,
      });
      expectNoGraphQLErrors(approved);
      stored = await repos.assignedItems.findById(row.id);
      expect(stored?.status).toBe("approved");
      expect(stored?.reviewNote).toBeNull();

      // approved → revoked → restored back to pending review.
      const revoked = await postGraphQL({
        app: testApp.app,
        query: REVOKE_REQUESTS,
        variables: { orderId: s.orderId, assignedItemIds: [row.id] },
        headers: s.auth,
      });
      expectNoGraphQLErrors(revoked);
      const restored = await postGraphQL({
        app: testApp.app,
        query: RESTORE_REQUESTS,
        variables: { orderId: s.orderId, assignedItemIds: [row.id] },
        headers: s.auth,
      });
      expectNoGraphQLErrors(restored);
      stored = await repos.assignedItems.findById(row.id);
      expect(stored?.status).toBe("pending");

      // Illegal edge: pending → revoked rejects the batch.
      const illegal = await postGraphQL({
        app: testApp.app,
        query: REVOKE_REQUESTS,
        variables: { orderId: s.orderId, assignedItemIds: [row.id] },
        headers: s.auth,
      });
      expectGraphQLErrorCode(illegal, "ASSIGNED_ITEM_INVALID_TRANSITION");
    });

    it("rejects issue actions on order-scoped rows at the repo gate", async () => {
      const s = await scaffold();
      const row = await createOrderRow(s, {
        scope: "order",
        status: "approved",
      });
      const issued = await repos.assignedItems.issueByIds({
        ids: [row.id],
        issuedByActorType: "user",
        issuedByActorId: null,
        issueSource: "internal",
      });
      expect(issued).toHaveLength(0);
      const stored = await repos.assignedItems.findById(row.id);
      expect(stored?.issuedAt).toBeNull();
    });

    it("keeps the queues order-scoped: rows from another order are rejected", async () => {
      const s = await scaffold();
      const other = await scaffold();
      const foreignRow = await createOrderRow(other, { scope: "order" });
      const body = await postGraphQL({
        app: testApp.app,
        query: APPROVE_REQUESTS,
        variables: { orderId: s.orderId, assignedItemIds: [foreignRow.id] },
        headers: s.auth,
      });
      expectGraphQLErrorCode(body, "NOT_FOUND");
    });

    it("blocks reactivation that would exceed the order's allocation, under the per-order lock", async () => {
      const s = await scaffold();
      // Allocation limit 2: two live rows fill it, a third declined row exists.
      await createOrderRow(s, { scope: "order", status: "approved" });
      await createOrderRow(s, { scope: "order", status: "pending" });
      const declinedRow = await createOrderRow(s, { scope: "order" });
      await repos.assignedItems.updateStatusByIds({
        ids: [declinedRow.id],
        status: "declined",
      });

      const blocked = await postGraphQL({
        app: testApp.app,
        query: APPROVE_REQUESTS,
        variables: { orderId: s.orderId, assignedItemIds: [declinedRow.id] },
        headers: s.auth,
      });
      expectGraphQLErrorCode(blocked, "INVALID_INPUT");
      const stored = await repos.assignedItems.findById(declinedRow.id);
      expect(stored?.status).toBe("declined");

      // Freeing a slot (revoke one approved row) lets the reactivation through.
      const approvedRows = await repos.assignedItems.listByOrderId({
        orderId: s.orderId,
        scope: "order",
        status: "approved",
      });
      await postGraphQL({
        app: testApp.app,
        query: REVOKE_REQUESTS,
        variables: {
          orderId: s.orderId,
          assignedItemIds: approvedRows.map((row) => row.id),
        },
        headers: s.auth,
      });
      const allowed = await postGraphQL({
        app: testApp.app,
        query: APPROVE_REQUESTS,
        variables: { orderId: s.orderId, assignedItemIds: [declinedRow.id] },
        headers: s.auth,
      });
      expectNoGraphQLErrors(allowed);
    });

    it("supports attendee decline with a note and clears it on approval", async () => {
      const s = await scaffold();
      const declined = await postGraphQL<{
        declineAttendee: { status: string; reviewNote: string | null };
      }>({
        app: testApp.app,
        query: DECLINE_ATTENDEE,
        variables: { attendeeId: s.attendeeId, reviewNote: "name incomplete" },
        headers: s.auth,
      });
      expectNoGraphQLErrors(declined);
      expect(declined.data?.declineAttendee).toMatchObject({
        status: "DECLINED",
        reviewNote: "name incomplete",
      });

      // Internal reactivation (declined → approved) applies the same note-clear
      // rule as a partner correction back to pending.
      const approved = await postGraphQL<{
        approveAttendee: { status: string; reviewNote: string | null };
      }>({
        app: testApp.app,
        query: APPROVE_ATTENDEE,
        variables: { attendeeId: s.attendeeId },
        headers: s.auth,
      });
      expectNoGraphQLErrors(approved);
      expect(approved.data?.approveAttendee).toMatchObject({
        status: "APPROVED",
        reviewNote: null,
      });
    });

    it("clears the note when a declined row returns to pending (portal-edit rule seam)", async () => {
      const s = await scaffold();
      const row = await createOrderRow(s, { scope: "attendee" });
      await postGraphQL({
        app: testApp.app,
        query: DECLINE_ASSIGNED_ITEMS,
        variables: {
          assignedItemIds: [row.id],
          reviewNote: "no date selected",
        },
        headers: s.auth,
      });
      let stored = await repos.assignedItems.findById(row.id);
      expect(stored?.reviewNote).toBe("no date selected");

      // The 0033 portal edit path flips declined → pending through the same
      // repo write; the note clears in that write. (declined → pending is not an
      // internal review transition, so exercise the repo seam directly.)
      await repos.assignedItems.updateStatusByIds({
        ids: [row.id],
        status: "pending",
      });
      stored = await repos.assignedItems.findById(row.id);
      expect(stored?.status).toBe("pending");
      expect(stored?.reviewNote).toBeNull();

      // Same rule on attendee rows through the attendees repo.
      await repos.attendees.update(s.attendeeId, {
        status: "declined",
        reviewNote: "duplicate of CRW-88",
      });
      const attendee = await repos.attendees.update(s.attendeeId, {
        status: "pending",
      });
      expect(attendee.reviewNote).toBeNull();
    });

    it("gates the order review queue actions on item.approve", async () => {
      const s = await scaffold();
      const row = await createOrderRow(s, { scope: "order" });
      const outsider = await registerGraphQLUser(testApp.app);
      await createGraphQLWorkspace(testApp.app, outsider.auth);
      const body = await postGraphQL({
        app: testApp.app,
        query: APPROVE_REQUESTS,
        variables: { orderId: s.orderId, assignedItemIds: [row.id] },
        headers: outsider.auth,
      });
      expectGraphQLErrorCode(body, "FORBIDDEN");
    });
  },
);
