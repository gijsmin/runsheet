import { randomUUID } from "node:crypto";
import type {
  CustomField,
  EventDate,
  Guestlist,
  Item,
} from "@runsheet/database";
import { items } from "@runsheet/database";
import { eq } from "drizzle-orm";
import type { TestApp } from "./app";
import { insertTestEventMembership } from "./events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  registerGraphQLUser,
} from "./graphql";
import { getSystemRole, insertTestMembership } from "./workspaces";

/**
 * Repo-seeded attendee fixture for the API integration suite.
 *
 * The standard `createGraphQLEvent` helper returns INTERNAL_SERVER_ERROR in the
 * test environment (a pre-existing 0028 billing issue), so the event graph is
 * seeded directly through `appContext.repos` instead of GraphQL. Only the viewer
 * + workspace are minted through GraphQL (`registerGraphQLUser` mints the authed
 * cookie and `createGraphQLWorkspace` creates the Owner membership + free
 * `workspace_billing` row, so entitlement checks pass). The attendee GraphQL
 * operations under test are then exercised with the returned `owner.auth` cookie.
 *
 * The Owner workspace role carries every `attendee.*` key and `item.assign`, so
 * the owner is the "has every key" viewer. `seedAttendeeViewer` adds a second
 * user for denial tests.
 */

export interface AttendeeFixture {
  owner: { id: string; auth: AuthHeaders };
  workspaceId: string;
  workspaceSlug: string;
  eventId: string;
  /** Default guestlist (CRW); carries the required `badge_name` field. */
  crewGuestlist: Guestlist;
  /** Move target (VIP); has NO required field, so a Crew->VIP move can succeed. */
  vipGuestlist: Guestlist;
  /** Move target (GATE) with a required `gate_code` field; gates moves that leave it unsatisfied. */
  gateGuestlist: Guestlist;
  /** Active custom fields on the crew guestlist. */
  crewTextField: CustomField;
  crewSelectField: CustomField;
  crewRequiredField: CustomField;
  /** Optional active field on the vip guestlist. */
  vipTextField: CustomField;
  /** Required active field on the gate guestlist. */
  gateRequiredField: CustomField;
  eventDates: EventDate[];
  items: {
    /** Active, scope=attendees, no guestlist/date targeting (assignable anywhere). */
    open: Item;
    /** Active, scope=attendees, targeted to the crew guestlist only. */
    crewOnly: Item;
    /** Active, scope=attendees, targeted to the vip guestlist only. */
    vipOnly: Item;
    /** Active, scope=orders (excludes attendees). */
    ordersScoped: Item;
    /** Active, appliesToMode=specific_dates, targeted to eventDates[0]. */
    dated: Item;
    /** Soft-deleted item. */
    deleted: Item;
  };
}

const futureDate = (hoursFromNow: number): Date =>
  new Date(Date.now() + hoursFromNow * 60 * 60_000);

/**
 * Seeds a full attendee-ready event graph and returns the owner auth + all ids.
 * Call inside a `describeWithTestApp` test after `truncateAll` + `seedSystemData`.
 */
export const seedAttendeeFixture = async (
  testApp: TestApp,
): Promise<AttendeeFixture> => {
  const owner = await registerGraphQLUser(testApp.app);
  const workspaceId = await createGraphQLWorkspace(
    testApp.app,
    owner.auth,
    "Attendee WS",
  );
  const workspace = await testApp.repos.workspaces.findById(workspaceId);
  if (!workspace) throw new Error("seedAttendeeFixture: workspace missing");

  const repos = testApp.repos;

  const event = await repos.events.create({
    workspaceId,
    name: "Launch",
    slug: `launch-${randomUUID()}`,
    timezone: "UTC",
    status: "active",
    createdBy: owner.id,
    updatedBy: owner.id,
  });

  // Single-date by default: a date-less `createAttendee` auto-assigns this date,
  // so the broad attendee suites don't each have to pass `eventDateIds`. Tests
  // that need a multi-date event add a second date locally (see
  // `assigned-items.integration.test.ts`, `attendee-dates.integration.test.ts`).
  const eventDates = [
    await repos.eventDates.create({
      workspaceId,
      eventId: event.id,
      startsAt: futureDate(24),
      endsAt: futureDate(28),
      name: "Day 1",
    }),
  ];

  const crewGuestlist = await repos.guestlists.create({
    workspaceId,
    eventId: event.id,
    name: "Crew",
    slug: `crew-${randomUUID()}`,
    codePrefix: "CRW",
    sortOrder: 0,
  });
  const vipGuestlist = await repos.guestlists.create({
    workspaceId,
    eventId: event.id,
    name: "VIP",
    slug: `vip-${randomUUID()}`,
    codePrefix: "VIP",
    sortOrder: 1,
  });
  const gateGuestlist = await repos.guestlists.create({
    workspaceId,
    eventId: event.id,
    name: "Gate",
    slug: `gate-${randomUUID()}`,
    codePrefix: "GATE",
    sortOrder: 2,
  });

  const crewTextField = await repos.customFields.create({
    workspaceId,
    eventId: event.id,
    guestlistId: crewGuestlist.id,
    label: "Meal",
    key: "meal",
    type: "text",
    sortOrder: 0,
  });
  const crewSelectField = await repos.customFields.create({
    workspaceId,
    eventId: event.id,
    guestlistId: crewGuestlist.id,
    label: "Shirt size",
    key: "shirt_size",
    type: "select",
    sortOrder: 1,
    options: [
      { value: "s", label: "S", sortOrder: 0 },
      { value: "m", label: "M", sortOrder: 1 },
      { value: "l", label: "L", sortOrder: 2 },
    ],
  });
  const crewRequiredField = await repos.customFields.create({
    workspaceId,
    eventId: event.id,
    guestlistId: crewGuestlist.id,
    label: "Badge name",
    key: "badge_name",
    type: "text",
    sortOrder: 2,
    required: true,
  });

  const vipTextField = await repos.customFields.create({
    workspaceId,
    eventId: event.id,
    guestlistId: vipGuestlist.id,
    label: "VIP tier",
    key: "vip_tier",
    type: "text",
    sortOrder: 0,
  });
  const gateRequiredField = await repos.customFields.create({
    workspaceId,
    eventId: event.id,
    guestlistId: gateGuestlist.id,
    label: "Gate code",
    key: "gate_code",
    type: "text",
    sortOrder: 0,
    required: true,
  });

  const open = await repos.items.create({
    workspaceId,
    eventId: event.id,
    name: "Wristband",
    category: "access",
    appliesToMode: "not_date_specific",
    assignmentScope: "attendees",
  });
  const crewOnly = await repos.items.create({
    workspaceId,
    eventId: event.id,
    name: "Crew laminate",
    category: "access",
    appliesToMode: "not_date_specific",
    assignmentScope: "attendees",
  });
  await repos.itemGuestlists.replaceForItem({
    workspaceId,
    itemId: crewOnly.id,
    guestlistIds: [crewGuestlist.id],
  });
  const vipOnly = await repos.items.create({
    workspaceId,
    eventId: event.id,
    name: "VIP gift",
    category: "merch",
    appliesToMode: "not_date_specific",
    assignmentScope: "attendees",
  });
  await repos.itemGuestlists.replaceForItem({
    workspaceId,
    itemId: vipOnly.id,
    guestlistIds: [vipGuestlist.id],
  });
  const ordersScoped = await repos.items.create({
    workspaceId,
    eventId: event.id,
    name: "Box of programs",
    category: "logistics",
    appliesToMode: "not_date_specific",
    assignmentScope: "orders",
  });
  const dated = await repos.items.create({
    workspaceId,
    eventId: event.id,
    name: "Day-1 meal voucher",
    category: "voucher",
    appliesToMode: "specific_dates",
    assignmentScope: "attendees",
  });
  await repos.itemDates.replaceForItem({
    workspaceId,
    itemId: dated.id,
    eventDateIds: [eventDates[0]?.id ?? ""],
  });
  const activeDeleted = await repos.items.create({
    workspaceId,
    eventId: event.id,
    name: "Retired pass",
    category: "access",
    appliesToMode: "not_date_specific",
    assignmentScope: "attendees",
  });
  // 0027 ships only `archive` (status flip); there is no repo method that sets
  // `items.deleted_at`. The assign-eligibility helper rejects on `deletedAt`, so
  // mark the row deleted directly to exercise the "item deleted" rejection.
  const [deleted] = await testApp
    .getDb()
    .update(items)
    .set({ deletedAt: new Date() })
    .where(eq(items.id, activeDeleted.id))
    .returning();
  if (!deleted) throw new Error("seedAttendeeFixture: deleted item missing");

  return {
    owner,
    workspaceId,
    workspaceSlug: workspace.slug,
    eventId: event.id,
    crewGuestlist,
    vipGuestlist,
    gateGuestlist,
    crewTextField,
    crewSelectField,
    crewRequiredField,
    vipTextField,
    gateRequiredField,
    eventDates,
    items: { open, crewOnly, vipOnly, ordersScoped, dated, deleted },
  };
};

/** The event-membership role granted to a seeded viewer. */
export type ViewerEventRole =
  | "event_manager"
  | "checkin_staff"
  | "item_assigner"
  | "none";

export interface SeededViewer {
  id: string;
  auth: AuthHeaders;
}

/**
 * Registers a second user, adds them to the fixture workspace with the read-only
 * `viewer` workspace role (only `workspace.view`), then optionally grants an event
 * membership so the viewer's event permission set can be controlled precisely:
 *
 * - `"event_manager"` → every attendee key + `item.assign` + `item.approve`.
 * - `"checkin_staff"` → `event.view` + `attendee.view` only (per-field denial:
 *   has `attendee.view` but not `notes.view`/`related.view`/`attendee.activity.view`
 *   /`event.activity.view`).
 * - `"item_assigner"` → `item.assign` WITHOUT `item.approve` (review-first assign
 *   control: can create pending rows, cannot create approved ones or approve).
 * - `"none"` → no event membership, so no attendee keys at all (full FORBIDDEN).
 *
 * The workspace `viewer` role grants no attendee keys, so the event membership is
 * the sole source of attendee permissions for the seeded viewer.
 */
export const seedAttendeeViewer = async (
  testApp: TestApp,
  fixture: Pick<AttendeeFixture, "workspaceId" | "eventId" | "owner">,
  eventRole: ViewerEventRole,
): Promise<SeededViewer> => {
  const db = testApp.getDb();
  const viewer = await registerGraphQLUser(testApp.app);
  const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
  const membership = await insertTestMembership(db, {
    workspaceId: fixture.workspaceId,
    userId: viewer.id,
    roleId: workspaceViewerRole.id,
  });

  if (eventRole !== "none") {
    const role = await getSystemRole(db, "event", eventRole);
    await insertTestEventMembership(db, {
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      workspaceMembershipId: membership.id,
      roleId: role.id,
      createdBy: fixture.owner.id,
    });
  }

  return { id: viewer.id, auth: viewer.auth };
};
