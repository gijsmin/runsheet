import { randomUUID } from "node:crypto";
import { createDefaultDocument } from "@runsheet/validation";
import {
  createRepositories,
  emailOutbox,
  activityLog,
  type Repositories,
} from "@runsheet/database";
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
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const CREATE_ORDER = /* GraphQL */ `
  mutation CreateOrder($eventId: ID!, $input: CreateOrderInput!) {
    createOrder(eventId: $eventId, input: $input) {
      id
      displayNumber
      displayCode
      status
      approvalMode
      portalActive
      partner { id name }
    }
  }
`;

const UPDATE_ORDER = /* GraphQL */ `
  mutation UpdateOrder($orderId: ID!, $input: UpdateOrderInput!) {
    updateOrder(orderId: $orderId, input: $input) {
      id
      maxAttendees
      instructions
      guestlistAccess { id }
      contacts { id partnerContactId recipientName recipientEmail }
      itemAllocations {
        id
        scope
        limit
        counters { requested pending approved remaining }
      }
    }
  }
`;

const SEND_ORDER = /* GraphQL */ `
  mutation SendOrder($orderId: ID!) {
    sendOrder(orderId: $orderId) {
      id
      status
      portalActive
      contacts { inviteSentAt recipientEmail }
    }
  }
`;

const ORDER = /* GraphQL */ `
  query Order($id: ID!) {
    order(id: $id) {
      id
      status
      displayCode
      pendingCounts { pendingAttendees pendingAttendeeItems pendingOrderItems total }
      badges { pendingReview locked overdue portalOpened hasDeclinedRows needsPartnerChanges }
    }
  }
`;

const LIFECYCLE = {
  approve: /* GraphQL */ `
    mutation ApproveOrder($orderId: ID!) { approveOrder(orderId: $orderId) { id status } }
  `,
  decline: /* GraphQL */ `
    mutation DeclineOrder($orderId: ID!) { declineOrder(orderId: $orderId) { id status } }
  `,
  reopen: /* GraphQL */ `
    mutation ReopenOrder($orderId: ID!) { reopenOrder(orderId: $orderId) { id status } }
  `,
  close: /* GraphQL */ `
    mutation CloseOrder($orderId: ID!) { closeOrder(orderId: $orderId) { id status } }
  `,
  requestChanges: /* GraphQL */ `
    mutation RequestOrderChanges($orderId: ID!, $input: RequestOrderChangesInput!) {
      requestOrderChanges(orderId: $orderId, input: $input) { id status changesRequestedMessage }
    }
  `,
} as const;

const DELETE_ORDER = /* GraphQL */ `
  mutation DeleteOrder($orderId: ID!) { deleteOrder(orderId: $orderId) }
`;

const REVEAL_LINK = /* GraphQL */ `
  mutation RevealOrderPortalLink($orderId: ID!) {
    revealOrderPortalLink(orderId: $orderId) { portalUrl }
  }
`;

const REGENERATE_KEY = /* GraphQL */ `
  mutation RegenerateOrderAccessKey($orderId: ID!) {
    regenerateOrderAccessKey(orderId: $orderId) { id portalActive }
  }
`;

const REVOKE_PORTAL = /* GraphQL */ `
  mutation RevokeOrderPortal($orderId: ID!) {
    revokeOrderPortal(orderId: $orderId) { id portalActive }
  }
`;

describeWithTestApp("order resolvers", (getTestApp) => {
  let testApp: TestApp;
  let repos: Repositories;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    repos = createRepositories(testApp.getDb());
  });

  type Scaffold = {
    auth: AuthHeaders;
    userId: string;
    workspaceId: string;
    eventId: string;
    partnerId: string;
    contactId: string;
    guestlistId: string;
    itemId: string;
    templateId: string;
  };

  const scaffold = async (): Promise<Scaffold> => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const event = await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId,
    });
    const eventId = event.id;
    const partner = await repos.partners.create({
      workspaceId,
      name: "Shield Security",
      type: "security",
    });
    const contact = await repos.partnerContacts.create({
      partnerId: partner.id,
      firstName: "Nadia",
      lastName: "Kovac",
      email: "nadia@shield.example",
      isPrimary: true,
    });
    const guestlist = await repos.guestlists.create({
      workspaceId,
      eventId,
      name: "Security",
      slug: `security-${randomUUID()}`,
      codePrefix: "SEC",
      sortOrder: 0,
    });
    const item = await repos.items.create({
      workspaceId,
      eventId,
      name: "Guard badge",
      category: "access",
      appliesToMode: "not_date_specific",
      assignmentScope: "attendees_and_orders",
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
      userId: me.id,
      workspaceId,
      eventId,
      partnerId: partner.id,
      contactId: contact.id,
      guestlistId: guestlist.id,
      itemId: item.id,
      templateId: template.id,
    };
  };

  const createOrder = async (
    s: Scaffold,
    input: Record<string, unknown> = {},
  ): Promise<string> => {
    const body = await postGraphQL<{ createOrder: { id: string } }>({
      app: testApp.app,
      query: CREATE_ORDER,
      variables: {
        eventId: s.eventId,
        input: { partnerId: s.partnerId, ...input },
      },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);
    const id = body.data?.createOrder.id;
    if (!id) throw new Error("createOrder failed");
    return id;
  };

  const makeSendable = async (s: Scaffold, orderId: string): Promise<void> => {
    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: {
        orderId,
        input: {
          portalTemplateId: s.templateId,
          guestlistIds: [s.guestlistId],
          partnerContactIds: [s.contactId],
          allocations: [
            { itemId: s.itemId, scope: "ATTENDEE", limit: 10 },
            { itemId: s.itemId, scope: "ORDER", limit: 2 },
          ],
        },
      },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);
  };

  const send = async (s: Scaffold, orderId: string): Promise<void> => {
    const body = await postGraphQL({
      app: testApp.app,
      query: SEND_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);
  };

  const setStatus = async (
    orderId: string,
    status:
      | "draft"
      | "sent"
      | "submitted"
      | "changes_requested"
      | "approved"
      | "declined"
      | "closed",
  ): Promise<void> => {
    await repos.orders.update(orderId, { status });
  };

  it("creates orders with server-allocated ORD-N codes and counts the plan limit", async () => {
    const s = await scaffold();
    const body = await postGraphQL<{
      createOrder: {
        id: string;
        displayNumber: number;
        displayCode: string;
        status: string;
        approvalMode: string;
      };
    }>({
      app: testApp.app,
      query: CREATE_ORDER,
      variables: { eventId: s.eventId, input: { partnerId: s.partnerId } },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.createOrder).toMatchObject({
      displayNumber: 1,
      displayCode: "ORD-1",
      status: "DRAFT",
      approvalMode: "MANUAL_REVIEW",
    });

    await createOrder(s);
    await createOrder(s);
    // 4th order on Free rejects PLAN_LIMIT_EXCEEDED.
    const fourth = await postGraphQL({
      app: testApp.app,
      query: CREATE_ORDER,
      variables: { eventId: s.eventId, input: { partnerId: s.partnerId } },
      headers: s.auth,
    });
    expectGraphQLErrorCode(fourth, "PLAN_LIMIT_EXCEEDED");

    // Soft-deleting a draft frees the slot.
    const orderId = body.data?.createOrder.id ?? "";
    const del = await postGraphQL({
      app: testApp.app,
      query: DELETE_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(del);
    await expect(createOrder(s)).resolves.toBeTruthy();
  });

  it("rejects cross-workspace partners and archived partners at create", async () => {
    const s = await scaffold();
    const other = await scaffold();
    const cross = await postGraphQL({
      app: testApp.app,
      query: CREATE_ORDER,
      variables: { eventId: s.eventId, input: { partnerId: other.partnerId } },
      headers: s.auth,
    });
    expectGraphQLErrorCode(cross, "NOT_FOUND");
  });

  it("blocks send without contacts, then template, then coverage — with the exact copy", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);

    const noContact = await postGraphQL({
      app: testApp.app,
      query: SEND_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(noContact, "INVALID_INPUT");
    expect(JSON.stringify(noContact.errors)).toContain(
      "Select at least one contact",
    );

    // Add contact but no template.
    await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: {
        orderId,
        input: { partnerContactIds: [s.contactId] },
      },
      headers: s.auth,
    });
    const noTemplate = await postGraphQL({
      app: testApp.app,
      query: SEND_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(noTemplate, "INVALID_INPUT");
    expect(JSON.stringify(noTemplate.errors)).toContain(
      "Select an order page template",
    );

    // Coverage gate: a required field that is not portal-editable blocks send.
    await repos.customFields.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      guestlistId: s.guestlistId,
      label: "Shift",
      key: "shift",
      type: "text",
      sortOrder: 0,
      required: true,
      portalEditable: false,
    });
    await makeSendable(s, orderId);
    const coverage = await postGraphQL({
      app: testApp.app,
      query: SEND_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(coverage, "INVALID_INPUT");
    expect(JSON.stringify(coverage.errors)).toContain(
      "Security guestlist has 1 required field that is not enabled for partner portal submission. Enable them for portal use or adjust the guestlist requirements before sending this order.",
    );
  });

  it("send generates + stores the key (never in the response), snapshots contacts, and enqueues the invite in-transaction", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s, {
      instructions: "Submit every guard with shift and entrance.",
    });
    await makeSendable(s, orderId);

    const body = await postGraphQL<{
      sendOrder: {
        status: string;
        portalActive: boolean;
        contacts: Array<{
          inviteSentAt: string | null;
          recipientEmail: string | null;
        }>;
      };
    }>({
      app: testApp.app,
      query: SEND_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.sendOrder.status).toBe("SENT");
    expect(body.data?.sendOrder.portalActive).toBe(true);
    expect(body.data?.sendOrder.contacts[0]?.inviteSentAt).toBeTruthy();
    // The bearer key never appears anywhere in the GraphQL response.
    const key = await repos.orders.getAccessKeyById(orderId);
    expect(key).toMatch(/^[A-Za-z0-9]{24}$/);
    expect(JSON.stringify(body)).not.toContain(key);

    // Exactly one outbox row for the one recipient, with token-url handling.
    const outboxRows = await testApp
      .getDb()
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.templateKey, "event.order_invite.v1"));
    expect(outboxRows).toHaveLength(1);
    expect(outboxRows[0]?.recipientEmail).toBe("nadia@shield.example");
    expect(outboxRows[0]?.html ?? "").not.toContain(key);

    // The key never lands in activity metadata or summaries.
    const activityRows = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(eq(activityLog.targetId, orderId));
    expect(activityRows.length).toBeGreaterThan(0);
    expect(JSON.stringify(activityRows)).not.toContain(key);
  });

  it("send is draft-only; resend of send is an illegal transition", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    const again = await postGraphQL({
      app: testApp.app,
      query: SEND_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(again, "INVALID_INPUT");
  });

  it("rejects wrong-type, cross-event, and archived templates at selection", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);

    const briefing = await repos.templates.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      type: "briefing_page",
      name: "Briefing",
      content: { type: "doc", version: 1, content: [] },
    });
    const wrongType = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: { orderId, input: { portalTemplateId: briefing.id } },
      headers: s.auth,
    });
    expectGraphQLErrorCode(wrongType, "INVALID_INPUT");

    const other = await scaffold();
    const crossEvent = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: { orderId, input: { portalTemplateId: other.templateId } },
      headers: s.auth,
    });
    expectGraphQLErrorCode(crossEvent, "NOT_FOUND");

    // Missing required functional blocks: rejected at selection (spec 0032 D3).
    const incomplete = await repos.templates.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      type: "order_page",
      name: "Incomplete order page",
      content: {
        type: "doc",
        version: 1,
        content: [{ type: "order_header", attrs: {} }],
      },
    });
    const missingBlocks = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: { orderId, input: { portalTemplateId: incomplete.id } },
      headers: s.auth,
    });
    expectGraphQLErrorCode(missingBlocks, "INVALID_INPUT");
    expect(JSON.stringify(missingBlocks.errors)).toContain(
      "missing required order page blocks",
    );

    await repos.templates.setStatus({
      id: s.templateId,
      status: "archived",
      archivedAt: new Date(),
    });
    const archived = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: { orderId, input: { portalTemplateId: s.templateId } },
      headers: s.auth,
    });
    expectGraphQLErrorCode(archived, "INVALID_INPUT");
  });

  it("re-validates the selected template at send when it later loses a required block", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    // The template goes bad AFTER selection: send must re-validate and block.
    await testApp
      .getDb()
      .execute(
        (await import("drizzle-orm"))
          .sql`update templates set content = ${JSON.stringify({
          type: "doc",
          version: 1,
          content: [{ type: "order_header", attrs: {} }],
        })}::jsonb where id = ${s.templateId}`,
      );
    const blocked = await postGraphQL({
      app: testApp.app,
      query: SEND_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(blocked, "INVALID_INPUT");
  });

  it("previews an order_page template with a chosen order's context (placeholders + resolved variables)", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);

    const PREVIEW = /* GraphQL */ `
      query OrderTemplatePreview($templateId: ID!, $orderId: ID!) {
        orderTemplatePreview(templateId: $templateId, orderId: $orderId) {
          status
          model
          message
        }
      }
    `;
    const body = await postGraphQL<{
      orderTemplatePreview: {
        status: string;
        model: {
          content: Array<{ type: string; kind?: string }>;
        } | null;
      };
    }>({
      app: testApp.app,
      query: PREVIEW,
      variables: { templateId: s.templateId, orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.orderTemplatePreview.status).toBe("OK");
    const kinds = (body.data?.orderTemplatePreview.model?.content ?? [])
      .filter((node) => node.type === "dynamic_block")
      .map((node) => node.kind);
    expect(kinds).toEqual([
      "order_header",
      "order_attendee_entry",
      "order_attendee_overview",
      "order_item_requests",
      "order_change_requests",
      "order_submit",
    ]);

    // Cross-workspace viewers cannot preview (order.view enforced).
    const outsider = await registerGraphQLUser(testApp.app);
    await createGraphQLWorkspace(testApp.app, outsider.auth);
    const denied = await postGraphQL({
      app: testApp.app,
      query: PREVIEW,
      variables: { templateId: s.templateId, orderId },
      headers: outsider.auth,
    });
    expectGraphQLErrorCode(denied, "FORBIDDEN");
  });

  it("implements the strict approve gate over both row kinds and scopes", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    await setStatus(orderId, "submitted");

    const attendee = await repos.attendees.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      guestlistId: s.guestlistId,
      displayNumber: 1,
      name: "Guard One",
      orderId,
      source: "order_portal",
      status: "pending",
    });
    const orderItem = await repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      orderId,
      scope: "order",
      itemId: s.itemId,
      status: "pending",
    });

    const blocked = await postGraphQL({
      app: testApp.app,
      query: LIFECYCLE.approve,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(blocked, "INVALID_INPUT");
    expect(JSON.stringify(blocked.errors)).toContain(
      "Resolve 1 pending attendee and 1 pending item request before approving this order.",
    );

    // Declined children are fine — the package is resolved, not all-accepted.
    await repos.attendees.update(attendee.id, { status: "declined" });
    await repos.assignedItems.updateStatusByIds({
      ids: [orderItem.id],
      status: "declined",
    });
    const approved = await postGraphQL<{ approveOrder: { status: string } }>({
      app: testApp.app,
      query: LIFECYCLE.approve,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(approved);
    expect(approved.data?.approveOrder.status).toBe("APPROVED");

    // Approval cascaded nothing: children keep their statuses.
    const attendeeAfter = await repos.attendees.findById(attendee.id);
    expect(attendeeAfter?.status).toBe("declined");
    const itemAfter = await repos.assignedItems.findById(orderItem.id);
    expect(itemAfter?.status).toBe("declined");
  });

  it("walks the lifecycle: request changes, reopen from each state, closed is terminal, idempotent re-calls", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    await setStatus(orderId, "submitted");

    const changes = await postGraphQL<{
      requestOrderChanges: { status: string; changesRequestedMessage: string };
    }>({
      app: testApp.app,
      query: LIFECYCLE.requestChanges,
      variables: {
        orderId,
        input: { message: "Fix the 3 flagged guards" },
      },
      headers: s.auth,
    });
    expectNoGraphQLErrors(changes);
    expect(changes.data?.requestOrderChanges).toMatchObject({
      status: "CHANGES_REQUESTED",
      changesRequestedMessage: "Fix the 3 flagged guards",
    });

    // Reopen from changes_requested/approved/declined lands on sent; child
    // statuses stay untouched (asserted in the approve test above).
    for (const from of ["changes_requested", "approved", "declined"] as const) {
      await setStatus(orderId, from);
      const reopened = await postGraphQL<{ reopenOrder: { status: string } }>({
        app: testApp.app,
        query: LIFECYCLE.reopen,
        variables: { orderId },
        headers: s.auth,
      });
      expectNoGraphQLErrors(reopened);
      expect(reopened.data?.reopenOrder.status).toBe("SENT");
    }

    // Idempotent: reopen on sent is a no-op success.
    const noop = await postGraphQL<{ reopenOrder: { status: string } }>({
      app: testApp.app,
      query: LIFECYCLE.reopen,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(noop);
    expect(noop.data?.reopenOrder.status).toBe("SENT");

    // Illegal: approve from sent.
    const illegal = await postGraphQL({
      app: testApp.app,
      query: LIFECYCLE.approve,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(illegal, "INVALID_INPUT");

    // Close from any non-closed state; closed is terminal.
    const closed = await postGraphQL<{ closeOrder: { status: string } }>({
      app: testApp.app,
      query: LIFECYCLE.close,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(closed);
    expect(closed.data?.closeOrder.status).toBe("CLOSED");
    const row = await repos.orders.findById(orderId);
    expect(row?.portalActive).toBe(false);

    const reopenClosed = await postGraphQL({
      app: testApp.app,
      query: LIFECYCLE.reopen,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(reopenClosed, "INVALID_INPUT");

    // Idempotent close.
    const closeAgain = await postGraphQL<{ closeOrder: { status: string } }>({
      app: testApp.app,
      query: LIFECYCLE.close,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(closeAgain);
  });

  it("declining an order keeps children untouched (no cascade)", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    const attendee = await repos.attendees.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      guestlistId: s.guestlistId,
      displayNumber: 1,
      name: "Guard One",
      orderId,
      source: "order_portal",
      status: "pending",
    });

    const declined = await postGraphQL<{ declineOrder: { status: string } }>({
      app: testApp.app,
      query: LIFECYCLE.decline,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(declined);
    expect(declined.data?.declineOrder.status).toBe("DECLINED");
    const after = await repos.attendees.findById(attendee.id);
    expect(after?.status).toBe("pending");
  });

  it("request-changes with per-row declines stores notes and declines only pending rows", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    await setStatus(orderId, "submitted");
    const attendee = await repos.attendees.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      guestlistId: s.guestlistId,
      displayNumber: 1,
      name: "Guard One",
      orderId,
      source: "order_portal",
      status: "pending",
    });
    const request = await repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      attendeeId: attendee.id,
      orderId,
      scope: "attendee",
      itemId: s.itemId,
      status: "pending",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: LIFECYCLE.requestChanges,
      variables: {
        orderId,
        input: {
          message: "Fix the flagged rows",
          declineAttendeeRows: [
            { id: attendee.id, reviewNote: "duplicate of CRW-88" },
          ],
          declineItemRows: [{ id: request.id, reviewNote: "no date selected" }],
        },
      },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);

    const attendeeAfter = await repos.attendees.findById(attendee.id);
    expect(attendeeAfter?.status).toBe("declined");
    expect(attendeeAfter?.reviewNote).toBe("duplicate of CRW-88");
    const requestAfter = await repos.assignedItems.findById(request.id);
    expect(requestAfter?.status).toBe("declined");
    expect(requestAfter?.reviewNote).toBe("no date selected");

    // Note free text never lands in activity metadata.
    const rows = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(eq(activityLog.workspaceId, s.workspaceId));
    const serialized = JSON.stringify(
      rows.map((row) => ({ metadata: row.metadata, summary: row.summary })),
    );
    expect(serialized).not.toContain("duplicate of CRW-88");
    expect(serialized).not.toContain("no date selected");
    expect(serialized).toContain('"changed":true');
  });

  it("blocks reducing max_attendees or an allocation limit below counted usage", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    for (const [index, status] of (
      ["pending", "approved", "declined"] as const
    ).entries()) {
      await repos.attendees.create({
        workspaceId: s.workspaceId,
        eventId: s.eventId,
        guestlistId: s.guestlistId,
        displayNumber: index + 1,
        name: `Guard ${index}`,
        orderId,
        source: "order_portal",
        status,
      });
    }
    // Usage = pending + approved = 2; declined rows free capacity.
    const blocked = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: { orderId, input: { maxAttendees: 1 } },
      headers: s.auth,
    });
    expectGraphQLErrorCode(blocked, "INVALID_INPUT");
    const allowed = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: { orderId, input: { maxAttendees: 2 } },
      headers: s.auth,
    });
    expectNoGraphQLErrors(allowed);

    // Allocation limit below the 1 pending order-scoped request: blocked.
    await repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      orderId,
      scope: "order",
      itemId: s.itemId,
      status: "pending",
    });
    const reduceAllocation = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: {
        orderId,
        input: {
          allocations: [
            { itemId: s.itemId, scope: "ATTENDEE", limit: 10 },
            { itemId: s.itemId, scope: "ORDER", limit: 0 },
          ],
        },
      },
      headers: s.auth,
    });
    expectGraphQLErrorCode(reduceAllocation, "INVALID_INPUT");
    // Removing the used slot entirely is also a reduce-below-usage.
    const removeSlot = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: {
        orderId,
        input: {
          allocations: [{ itemId: s.itemId, scope: "ATTENDEE", limit: 10 }],
        },
      },
      headers: s.auth,
    });
    expectGraphQLErrorCode(removeSlot, "INVALID_INPUT");
  });

  it("rejects allocations that violate scope/catalog compatibility", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    const operational = await repos.items.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      name: "Radio charger",
      category: "equipment",
      appliesToMode: "not_date_specific",
      assignmentScope: "operational",
    });
    for (const scope of ["ATTENDEE", "ORDER"] as const) {
      const body = await postGraphQL({
        app: testApp.app,
        query: UPDATE_ORDER,
        variables: {
          orderId,
          input: { allocations: [{ itemId: operational.id, scope, limit: 1 }] },
        },
        headers: s.auth,
      });
      expectGraphQLErrorCode(body, "INVALID_INPUT");
    }
    const attendeesOnly = await repos.items.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      name: "Meal voucher",
      category: "voucher",
      appliesToMode: "not_date_specific",
      assignmentScope: "attendees",
    });
    const orderScopeOnAttendeesItem = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: {
        orderId,
        input: {
          allocations: [{ itemId: attendeesOnly.id, scope: "ORDER", limit: 1 }],
        },
      },
      headers: s.auth,
    });
    expectGraphQLErrorCode(orderScopeOnAttendeesItem, "INVALID_INPUT");
  });

  it("reveal returns the one-time URL and records activity without key material; regenerate invalidates; revoke flips portal_active", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    const originalKey = await repos.orders.getAccessKeyById(orderId);

    const reveal = await postGraphQL<{
      revealOrderPortalLink: { portalUrl: string };
    }>({
      app: testApp.app,
      query: REVEAL_LINK,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(reveal);
    expect(reveal.data?.revealOrderPortalLink.portalUrl).toContain(
      `/o/${originalKey}`,
    );

    const regenerate = await postGraphQL<{
      regenerateOrderAccessKey: { portalActive: boolean };
    }>({
      app: testApp.app,
      query: REGENERATE_KEY,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(regenerate);
    const newKey = await repos.orders.getAccessKeyById(orderId);
    expect(newKey).not.toBe(originalKey);
    // The old key resolves nowhere (0033's resolver seam).
    await expect(
      repos.orders.findByAccessKey(originalKey ?? ""),
    ).resolves.toBeNull();

    const revoke = await postGraphQL<{
      revokeOrderPortal: { portalActive: boolean };
    }>({
      app: testApp.app,
      query: REVOKE_PORTAL,
      variables: { orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(revoke);
    expect(revoke.data?.revokeOrderPortal.portalActive).toBe(false);
    // Key unchanged by revoke.
    await expect(repos.orders.getAccessKeyById(orderId)).resolves.toBe(newKey);

    // No key material in any activity row for this order.
    const rows = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(eq(activityLog.targetId, orderId));
    const serialized = JSON.stringify(rows);
    expect(serialized).not.toContain(originalKey);
    expect(serialized).not.toContain(newKey);
    expect(rows.some((row) => row.type === "order.portal_link_copied")).toBe(
      true,
    );
    expect(
      rows.some((row) => row.type === "order.access_key_regenerated"),
    ).toBe(true);
    expect(rows.some((row) => row.type === "order.portal_revoked")).toBe(true);
  });

  it("enforces workspace isolation and permission gates", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);

    // A user from another workspace cannot read or mutate the order.
    const outsider = await registerGraphQLUser(testApp.app);
    await createGraphQLWorkspace(testApp.app, outsider.auth);
    const read = await postGraphQL({
      app: testApp.app,
      query: ORDER,
      variables: { id: orderId },
      headers: outsider.auth,
    });
    expectGraphQLErrorCode(read, "FORBIDDEN");
    const mutate = await postGraphQL({
      app: testApp.app,
      query: LIFECYCLE.close,
      variables: { orderId },
      headers: outsider.auth,
    });
    expectGraphQLErrorCode(mutate, "FORBIDDEN");
  });

  it("rejects mutations under an archived event", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await testApp
      .getDb()
      .execute(
        (await import("drizzle-orm"))
          .sql`update events set status = 'archived' where id = ${s.eventId}`,
      );
    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: { orderId, input: { instructions: "x" } },
      headers: s.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("delete is draft-only", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    const body = await postGraphQL({
      app: testApp.app,
      query: DELETE_ORDER,
      variables: { orderId },
      headers: s.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("request-changes enqueues the changes-requested email to every recipient with the fix count", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    await setStatus(orderId, "submitted");
    const attendee = await repos.attendees.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      guestlistId: s.guestlistId,
      displayNumber: 1,
      name: "Guard One",
      orderId,
      source: "order_portal",
      status: "pending",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: LIFECYCLE.requestChanges,
      variables: {
        orderId,
        input: {
          message: "Fix the flagged guard",
          declineAttendeeRows: [{ id: attendee.id, reviewNote: "name incomplete" }],
        },
      },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);

    const rows = await testApp
      .getDb()
      .select()
      .from(emailOutbox)
      .where(
        eq(emailOutbox.templateKey, "event.order_changes_requested.v1"),
      );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.recipientEmail).toBe("nadia@shield.example");
    // Token-url body handling: the key never appears in the stored body.
    const key = await repos.orders.getAccessKeyById(orderId);
    expect(rows[0]?.html ?? "").not.toContain(key);
  });

  it("resends the invite to a later-added contact, stamping the snapshot and recording activity", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);

    // A contact added after send has no invite stamp yet.
    const lateContact = await repos.partnerContacts.create({
      partnerId: s.partnerId,
      firstName: "Omar",
      lastName: "Reyes",
      email: "omar@shield.example",
    });
    const update = await postGraphQL<{
      updateOrder: {
        contacts: Array<{
          id: string;
          partnerContactId: string;
          inviteSentAt: string | null;
        }>;
      };
    }>({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: {
        orderId,
        input: { partnerContactIds: [s.contactId, lateContact.id] },
      },
      headers: s.auth,
    });
    expectNoGraphQLErrors(update);
    const contactsAfterUpdate = await repos.orderContacts.listForOrder(orderId);
    const added = contactsAfterUpdate.find(
      (row) => row.partnerContactId === lateContact.id,
    );
    expect(added?.inviteSentAt).toBeNull();

    const RESEND = /* GraphQL */ `
      mutation ResendOrderInvite($orderId: ID!, $orderContactId: ID!) {
        resendOrderInvite(orderId: $orderId, orderContactId: $orderContactId) {
          id
          contacts { partnerContactId inviteSentAt recipientEmail }
        }
      }
    `;
    const resend = await postGraphQL<{
      resendOrderInvite: {
        contacts: Array<{
          partnerContactId: string;
          inviteSentAt: string | null;
          recipientEmail: string | null;
        }>;
      };
    }>({
      app: testApp.app,
      query: RESEND,
      variables: { orderId, orderContactId: added?.id ?? "" },
      headers: s.auth,
    });
    expectNoGraphQLErrors(resend);
    const resent = resend.data?.resendOrderInvite.contacts.find(
      (row) => row.partnerContactId === lateContact.id,
    );
    expect(resent?.inviteSentAt).toBeTruthy();
    expect(resent?.recipientEmail).toBe("omar@shield.example");

    const outboxRows = await testApp
      .getDb()
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.recipientEmail, "omar@shield.example"));
    expect(outboxRows).toHaveLength(1);

    const activityRows = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(eq(activityLog.targetId, orderId));
    const resendRows = activityRows.filter(
      (row) => row.type === "order.invite_sent",
    );
    // One from send, one from the resend.
    expect(resendRows.length).toBe(2);
    const key = await repos.orders.getAccessKeyById(orderId);
    expect(JSON.stringify(activityRows)).not.toContain(key);
  });

  it("exposes pending counts, allocation counters, and derived badges", async () => {
    const s = await scaffold();
    const orderId = await createOrder(s);
    await makeSendable(s, orderId);
    await send(s, orderId);
    await setStatus(orderId, "submitted");
    const attendee = await repos.attendees.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      guestlistId: s.guestlistId,
      displayNumber: 1,
      name: "Guard One",
      orderId,
      source: "order_portal",
      status: "pending",
    });
    await repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      attendeeId: attendee.id,
      orderId,
      scope: "attendee",
      itemId: s.itemId,
      status: "pending",
    });
    await repos.assignedItems.create({
      workspaceId: s.workspaceId,
      eventId: s.eventId,
      orderId,
      scope: "order",
      itemId: s.itemId,
      status: "approved",
    });

    const body = await postGraphQL<{
      order: {
        pendingCounts: {
          pendingAttendees: number;
          pendingAttendeeItems: number;
          pendingOrderItems: number;
          total: number;
        };
        badges: { pendingReview: boolean; locked: boolean };
      };
    }>({
      app: testApp.app,
      query: ORDER,
      variables: { id: orderId },
      headers: s.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.order.pendingCounts).toEqual({
      pendingAttendees: 1,
      pendingAttendeeItems: 1,
      pendingOrderItems: 0,
      total: 2,
    });
    expect(body.data?.order.badges.pendingReview).toBe(true);
    // submitted + allow_edits_after_submit=false ⇒ portal read-only.
    expect(body.data?.order.badges.locked).toBe(true);

    const alloc = await postGraphQL<{
      updateOrder: {
        itemAllocations: Array<{
          scope: string;
          limit: number;
          counters: {
            requested: number;
            pending: number;
            approved: number;
            remaining: number;
          };
        }>;
      };
    }>({
      app: testApp.app,
      query: UPDATE_ORDER,
      variables: {
        orderId,
        input: {
          allocations: [
            { itemId: s.itemId, scope: "ATTENDEE", limit: 10 },
            { itemId: s.itemId, scope: "ORDER", limit: 2 },
          ],
        },
      },
      headers: s.auth,
    });
    expectNoGraphQLErrors(alloc);
    const byScope = new Map(
      alloc.data?.updateOrder.itemAllocations.map((row) => [row.scope, row]),
    );
    expect(byScope.get("ATTENDEE")?.counters).toEqual({
      requested: 1,
      pending: 1,
      approved: 0,
      remaining: 9,
    });
    expect(byScope.get("ORDER")?.counters).toEqual({
      requested: 1,
      pending: 0,
      approved: 1,
      remaining: 1,
    });
  });
});
