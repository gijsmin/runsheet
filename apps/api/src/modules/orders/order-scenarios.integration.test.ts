import { randomUUID } from "node:crypto";
import {
  createRepositories,
  emailOutbox,
  type Repositories,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { createDefaultDocument } from "@runsheet/validation";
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
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Spec 0032 §Test Plan persona scenarios, run as end-to-end internal flows.
 * The portal side (0033) is simulated by writing rows through the repos with
 * the exact shapes 0033 will use (`source='order_portal'`, `order_id`,
 * `scope`), so the internal machinery is proven standalone.
 */

const UPDATE_ORDER = /* GraphQL */ `
  mutation UpdateOrder($orderId: ID!, $input: UpdateOrderInput!) {
    updateOrder(orderId: $orderId, input: $input) { id }
  }
`;
const SEND_ORDER = /* GraphQL */ `
  mutation SendOrder($orderId: ID!) { sendOrder(orderId: $orderId) { id status } }
`;
const APPROVE_ORDER = /* GraphQL */ `
  mutation ApproveOrder($orderId: ID!) { approveOrder(orderId: $orderId) { id status } }
`;
const REOPEN_ORDER = /* GraphQL */ `
  mutation ReopenOrder($orderId: ID!) { reopenOrder(orderId: $orderId) { id status } }
`;
const REQUEST_CHANGES = /* GraphQL */ `
  mutation RequestOrderChanges($orderId: ID!, $input: RequestOrderChangesInput!) {
    requestOrderChanges(orderId: $orderId, input: $input) { id status changesRequestedMessage }
  }
`;
const CREATE_ORDER = /* GraphQL */ `
  mutation CreateOrder($eventId: ID!, $input: CreateOrderInput!) {
    createOrder(eventId: $eventId, input: $input) { id displayCode }
  }
`;
const APPROVE_ATTENDEE = /* GraphQL */ `
  mutation ApproveAttendee($attendeeId: ID!) {
    approveAttendee(attendeeId: $attendeeId) { id status }
  }
`;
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
const ORDER = /* GraphQL */ `
  query Order($id: ID!) {
    order(id: $id) {
      id
      status
      pendingCounts { pendingAttendees pendingAttendeeItems pendingOrderItems total }
      badges { pendingReview hasDeclinedRows partiallyApproved }
      itemAllocations { scope limit counters { requested pending approved remaining } }
      itemRequests(scope: ORDER) { assignedItem { id status reviewNote } attendee { id } scope }
    }
  }
`;

describeWithTestApp("order persona scenarios (spec 0032)", (getTestApp) => {
  let testApp: TestApp;
  let repos: Repositories;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    repos = createRepositories(testApp.getDb());
  });

  const gql = async <T>(
    query: string,
    variables: Record<string, unknown>,
    auth: AuthHeaders,
  ) => {
    const body = await postGraphQL<T>({
      app: testApp.app,
      query,
      variables,
      headers: auth,
    });
    expectNoGraphQLErrors(body);
    return body;
  };

  const scaffold = async (args: {
    partnerName: string;
    guestlist: { name: string; codePrefix: string };
  }) => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const event = await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId,
    });
    const eventId = event.id;
    const partner = await repos.partners.create({
      workspaceId,
      name: args.partnerName,
      type: "supplier",
    });
    const contact = await repos.partnerContacts.create({
      partnerId: partner.id,
      firstName: "Coordinator",
      email: `coordinator-${randomUUID()}@partner.example`,
    });
    const guestlist = await repos.guestlists.create({
      workspaceId,
      eventId,
      name: args.guestlist.name,
      slug: `${args.guestlist.codePrefix.toLowerCase()}-${randomUUID()}`,
      codePrefix: args.guestlist.codePrefix,
      sortOrder: 0,
    });
    const template = await repos.templates.create({
      workspaceId,
      eventId,
      type: "order_page",
      name: "Order portal",
      content: createDefaultDocument("order_page"),
    });
    return {
      auth: me.auth,
      workspaceId,
      eventId,
      partnerId: partner.id,
      contactId: contact.id,
      guestlistId: guestlist.id,
      templateId: template.id,
    };
  };

  type S = Awaited<ReturnType<typeof scaffold>>;

  const createItem = (
    s: S,
    name: string,
    assignmentScope: "attendees" | "orders" | "attendees_and_orders",
  ) =>
    repos.items.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      name,
      category: "logistics",
      appliesToMode: "not_date_specific",
      assignmentScope,
    });

  const portalAttendee = (s: S, orderId: string, index: number) =>
    repos.attendees.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      guestlistId: s.guestlistId,
      displayNumber: index,
      name: `Crew ${index}`,
      orderId,
      source: "order_portal",
      status: "pending",
    });

  const portalItemRow = (
    s: S,
    orderId: string,
    itemId: string,
    args: { attendeeId?: string },
  ) =>
    repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      orderId,
      itemId,
      scope: args.attendeeId ? "attendee" : "order",
      ...(args.attendeeId ? { attendeeId: args.attendeeId } : {}),
      status: "pending",
    });

  it("security company: 12 guards, 3 declined with notes, fixed, strict approve", async () => {
    const s = await scaffold({
      partnerName: "Shield Security",
      guestlist: { name: "Security", codePrefix: "SEC" },
    });
    const badge = await createItem(s, "Guard badge", "attendees");
    const create = await gql<{ createOrder: { id: string } }>(
      CREATE_ORDER,
      {
        eventId: s.eventId,
        input: { partnerId: s.partnerId, maxAttendees: 120 },
      },
      s.auth,
    );
    const orderId = create.data?.createOrder.id ?? "";
    await gql(
      UPDATE_ORDER,
      {
        orderId,
        input: {
          portalTemplateId: s.templateId,
          guestlistIds: [s.guestlistId],
          partnerContactIds: [s.contactId],
          allocations: [{ itemId: badge.id, scope: "ATTENDEE", limit: 120 }],
        },
      },
      s.auth,
    );
    await gql(SEND_ORDER, { orderId }, s.auth);

    // Guards arrive over weeks; rows persist as pending (portal shapes).
    const guards = [];
    for (let index = 1; index <= 12; index++) {
      guards.push(await portalAttendee(s, orderId, index));
    }
    await repos.orders.update(orderId, { status: "submitted" });

    // Reviewer declines 3 with row notes + requests changes; email enqueued.
    const flagged = guards.slice(0, 3);
    const changes = await gql<{
      requestOrderChanges: { status: string };
    }>(
      REQUEST_CHANGES,
      {
        orderId,
        input: {
          message: "Fix the 3 flagged guards",
          declineAttendeeRows: flagged.map((guard, index) => ({
            id: guard.id,
            reviewNote: [
              "duplicate of CRW-88",
              "name incomplete",
              "no date selected",
            ][index],
          })),
        },
      },
      s.auth,
    );
    expect(changes.data?.requestOrderChanges.status).toBe("CHANGES_REQUESTED");
    const emails = await testApp
      .getDb()
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.templateKey, "event.order_changes_requested.v1"));
    expect(emails).toHaveLength(1);
    const declinedRow = await repos.attendees.findById(flagged[0]?.id ?? "");
    expect(declinedRow?.status).toBe("declined");
    expect(declinedRow?.reviewNote).toBe("duplicate of CRW-88");

    // Partner fixes the flagged rows (portal edit): back to pending, note cleared.
    for (const guard of flagged) {
      const fixed = await repos.attendees.update(guard.id, {
        status: "pending",
      });
      expect(fixed.reviewNote).toBeNull();
    }
    await repos.orders.update(orderId, { status: "submitted" });

    // 9 already-pending guards + 3 fixed → approve all but keep 3 pending first
    // to prove the strict gate with the exact reason.
    for (const guard of guards.slice(3)) {
      await gql(APPROVE_ATTENDEE, { attendeeId: guard.id }, s.auth);
    }
    const blocked = await postGraphQL({
      app: testApp.app,
      query: APPROVE_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(blocked, "INVALID_INPUT");
    expect(JSON.stringify(blocked.errors)).toContain(
      "Resolve 3 pending attendees before approving this order.",
    );

    for (const guard of flagged) {
      await gql(APPROVE_ATTENDEE, { attendeeId: guard.id }, s.auth);
    }
    const approved = await gql<{ approveOrder: { status: string } }>(
      APPROVE_ORDER,
      { orderId },
      s.auth,
    );
    expect(approved.data?.approveOrder.status).toBe("APPROVED");
  });

  it("food stand: order-scoped services reviewed in their own queue; approval is not fulfillment", async () => {
    const s = await scaffold({
      partnerName: "Bella Foods",
      guestlist: { name: "Vendors", codePrefix: "VND" },
    });
    const vendorBadge = await createItem(s, "Vendor badge", "attendees");
    const power16 = await createItem(s, "Power drop — 16A", "orders");
    const water = await createItem(s, "Water connection", "orders");
    const vehicle = await createItem(s, "Vehicle pass", "attendees_and_orders");

    const create = await gql<{ createOrder: { id: string } }>(
      CREATE_ORDER,
      {
        eventId: s.eventId,
        input: { partnerId: s.partnerId, maxAttendees: 8 },
      },
      s.auth,
    );
    const orderId = create.data?.createOrder.id ?? "";
    await gql(
      UPDATE_ORDER,
      {
        orderId,
        input: {
          portalTemplateId: s.templateId,
          guestlistIds: [s.guestlistId],
          partnerContactIds: [s.contactId],
          allocations: [
            { itemId: vendorBadge.id, scope: "ATTENDEE", limit: 8 },
            { itemId: power16.id, scope: "ORDER", limit: 2 },
            { itemId: water.id, scope: "ORDER", limit: 1 },
            { itemId: vehicle.id, scope: "ORDER", limit: 2 },
          ],
        },
      },
      s.auth,
    );
    await gql(SEND_ORDER, { orderId }, s.auth);

    // Staff (attendee-scoped) + company services (order-scoped, no attendee).
    const staff = await portalAttendee(s, orderId, 1);
    await portalItemRow(s, orderId, vendorBadge.id, { attendeeId: staff.id });
    const powerRow1 = await portalItemRow(s, orderId, power16.id, {});
    const powerRow2 = await portalItemRow(s, orderId, power16.id, {});
    const waterRow = await portalItemRow(s, orderId, water.id, {});
    const vehicleRow1 = await portalItemRow(s, orderId, vehicle.id, {});
    const vehicleRow2 = await portalItemRow(s, orderId, vehicle.id, {});
    await repos.orders.update(orderId, { status: "submitted" });

    // The order-level queue resolves independently of the per-person queue.
    const orderQueue = await gql<{
      order: {
        itemRequests: Array<{
          assignedItem: { id: string };
          attendee: { id: string } | null;
        }>;
        itemAllocations: Array<{
          scope: string;
          limit: number;
          counters: { requested: number; remaining: number };
        }>;
      };
    }>(ORDER, { id: orderId }, s.auth);
    const queueRows = orderQueue.data?.order.itemRequests ?? [];
    expect(queueRows).toHaveLength(5);
    expect(queueRows.every((row) => row.attendee === null)).toBe(true);
    const power16Alloc = orderQueue.data?.order.itemAllocations.find(
      (alloc) => alloc.scope === "ORDER" && alloc.limit === 2,
    );
    expect(power16Alloc?.counters.requested).toBe(2);
    expect(power16Alloc?.counters.remaining).toBe(0);

    // Attendee-keyed reads never see order-scoped rows.
    const attendeeRows = await repos.assignedItems.listByAttendeeIds({
      attendeeIds: [staff.id],
    });
    expect(attendeeRows).toHaveLength(1);
    expect(attendeeRows[0]?.scope).toBe("attendee");

    // Review: approve power/water, decline one vehicle pass with a note.
    await gql(APPROVE_ATTENDEE, { attendeeId: staff.id }, s.auth);
    await gql(
      APPROVE_REQUESTS,
      {
        orderId,
        assignedItemIds: [
          attendeeRows[0]?.id ?? "",
          powerRow1.id,
          powerRow2.id,
          waterRow.id,
          vehicleRow1.id,
        ],
      },
      s.auth,
    );
    await gql(
      DECLINE_REQUESTS,
      {
        orderId,
        assignedItemIds: [vehicleRow2.id],
        reviewNote: "only 1 vehicle allowed on site — reduced",
      },
      s.auth,
    );

    // Zero pending → the package is resolved; declined rows are fine (D5).
    const approved = await gql<{ approveOrder: { status: string } }>(
      APPROVE_ORDER,
      { orderId },
      s.auth,
    );
    expect(approved.data?.approveOrder.status).toBe("APPROVED");

    // Approval ≠ fulfillment: order-scoped rows are not issuable.
    const issued = await repos.assignedItems.issueByIds({
      ids: [powerRow1.id],
      issuedByActorType: "user",
      issuedByActorId: null,
      issueSource: "internal",
    });
    expect(issued).toHaveLength(0);
  });

  it("production supplier: late changes reopen the order; it never reads approved with pending rows", async () => {
    const s = await scaffold({
      partnerName: "StageWorks",
      guestlist: { name: "Crew", codePrefix: "CRW" },
    });
    const radio = await createItem(s, "Radio pack", "attendees_and_orders");
    const create = await gql<{ createOrder: { id: string } }>(
      CREATE_ORDER,
      {
        eventId: s.eventId,
        input: { partnerId: s.partnerId, approvalMode: "AUTO_APPROVAL" },
      },
      s.auth,
    );
    const orderId = create.data?.createOrder.id ?? "";
    await gql(
      UPDATE_ORDER,
      {
        orderId,
        input: {
          portalTemplateId: s.templateId,
          guestlistIds: [s.guestlistId],
          partnerContactIds: [s.contactId],
          allocations: [{ itemId: radio.id, scope: "ORDER", limit: 10 }],
        },
      },
      s.auth,
    );
    await gql(SEND_ORDER, { orderId }, s.auth);

    const crewOne = await portalAttendee(s, orderId, 1);
    const crewTwo = await portalAttendee(s, orderId, 2);
    await repos.orders.update(orderId, { status: "submitted" });
    await gql(APPROVE_ATTENDEE, { attendeeId: crewOne.id }, s.auth);
    await gql(APPROVE_ATTENDEE, { attendeeId: crewTwo.id }, s.auth);
    await gql(APPROVE_ORDER, { orderId }, s.auth);

    // Two crew names change after approval → reopen; children stay approved.
    const reopened = await gql<{ reopenOrder: { status: string } }>(
      REOPEN_ORDER,
      { orderId },
      s.auth,
    );
    expect(reopened.data?.reopenOrder.status).toBe("SENT");
    expect((await repos.attendees.findById(crewOne.id))?.status).toBe(
      "approved",
    );

    // The partner edits both rows (portal shape: edits return rows to pending).
    await repos.attendees.update(crewOne.id, {
      name: "Replacement Tech 1",
      status: "pending",
    });
    await repos.attendees.update(crewTwo.id, {
      name: "Replacement Tech 2",
      status: "pending",
    });
    await repos.orders.update(orderId, { status: "submitted" });

    // A reopened-and-changed order is never silently approved: the strict gate
    // blocks until the changed rows are re-reviewed.
    const blocked = await postGraphQL({
      app: testApp.app,
      query: APPROVE_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(blocked, "INVALID_INPUT");
    expect(JSON.stringify(blocked.errors)).toContain(
      "Resolve 2 pending attendees before approving this order.",
    );

    await gql(APPROVE_ATTENDEE, { attendeeId: crewOne.id }, s.auth);
    await gql(APPROVE_ATTENDEE, { attendeeId: crewTwo.id }, s.auth);
    const reapproved = await gql<{ approveOrder: { status: string } }>(
      APPROVE_ORDER,
      { orderId },
      s.auth,
    );
    expect(reapproved.data?.approveOrder.status).toBe("APPROVED");
  });
});
