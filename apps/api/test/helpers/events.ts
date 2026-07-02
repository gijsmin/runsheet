import type { Db, EventMembership } from "@runsheet/database";
import {
  activityLog,
  createDbProvider,
  eventDates,
  eventMemberships,
  events,
  guestlists,
} from "@runsheet/database";
import { and, eq, inArray } from "drizzle-orm";
import type { TestApp } from "./app";
import { type AuthHeaders, postGraphQL } from "./graphql";

const CREATE_EVENT_MUTATION = /* GraphQL */ `
  mutation CreateEvent($workspaceId: ID!, $input: CreateEventInput!) {
    createEvent(workspaceId: $workspaceId, input: $input) { id }
  }
`;

const CREATE_EVENT_DATE_MUTATION = /* GraphQL */ `
  mutation CreateEventDate($eventId: ID!, $input: CreateEventDateInput!) {
    createEventDate(eventId: $eventId, input: $input) { id }
  }
`;

const ACTIVATE_EVENT_MUTATION = /* GraphQL */ `
  mutation ActivateEvent($eventId: ID!) {
    activateEvent(eventId: $eventId) { id status }
  }
`;

const REMOVE_EVENT_DATE_MUTATION = /* GraphQL */ `
  mutation RemoveEventDate($eventDateId: ID!) {
    removeEventDate(eventDateId: $eventDateId)
  }
`;

const GRANT_EVENT_MEMBERSHIP_MUTATION = /* GraphQL */ `
  mutation GrantEventMembership($input: GrantEventMembershipInput!) {
    grantEventMembership(input: $input) { id }
  }
`;

type MinimalCreateEventInputArgs = {
  name?: string;
  timezone?: string;
  slug?: string;
  startsAt?: Date | string;
  endsAt?: Date | string;
  guestlistName?: string;
};

export type TestEventDateInput = {
  eventId: string;
  startsAt: Date | string;
  endsAt: Date | string;
  name?: string;
  isShowDay?: boolean;
};

export const buildMinimalCreateEventInput = (
  args: MinimalCreateEventInputArgs = {},
): Record<string, unknown> => {
  const startsAt = args.startsAt ?? new Date(Date.now() + 60 * 60_000);
  const endsAt = args.endsAt ?? new Date(Date.now() + 2 * 60 * 60_000);
  const toIso = (value: Date | string) =>
    value instanceof Date ? value.toISOString() : value;

  return {
    name: args.name ?? "Test Event",
    timezone: args.timezone ?? "Europe/Amsterdam",
    ...(args.slug !== undefined ? { slug: args.slug } : {}),
    dates: [
      {
        startsAt: toIso(startsAt),
        endsAt: toIso(endsAt),
        isShowDay: true,
      },
    ],
    guestlists: [{ name: args.guestlistName ?? "Guests" }],
  };
};

/** Creates a draft event via GraphQL and returns its id. */
export const createGraphQLEvent = async (
  app: TestApp["app"],
  auth: AuthHeaders,
  args: { workspaceId: string; name?: string; timezone?: string },
): Promise<{ id: string }> => {
  const body = await postGraphQL<{ createEvent: { id: string } }>({
    app,
    query: CREATE_EVENT_MUTATION,
    variables: {
      workspaceId: args.workspaceId,
      input: buildMinimalCreateEventInput({
        name: args.name ?? "Test Event",
        timezone: args.timezone ?? "Europe/Amsterdam",
      }),
    },
    headers: auth,
  });
  const id = body.data?.createEvent.id;
  if (!id) {
    throw new Error(
      `createGraphQLEvent failed: ${JSON.stringify(body.errors ?? body)}`,
    );
  }
  await resetCreatedEventToDraft(id);
  return { id };
};

/** Creates an event date via GraphQL and returns its id. */
export const createGraphQLEventDate = async (
  app: TestApp["app"],
  auth: AuthHeaders,
  args: TestEventDateInput,
): Promise<{ id: string }> => {
  const startsAt =
    args.startsAt instanceof Date ? args.startsAt.toISOString() : args.startsAt;
  const endsAt =
    args.endsAt instanceof Date ? args.endsAt.toISOString() : args.endsAt;
  const body = await postGraphQL<{ createEventDate: { id: string } }>({
    app,
    query: CREATE_EVENT_DATE_MUTATION,
    variables: {
      eventId: args.eventId,
      input: {
        startsAt,
        endsAt,
        name: args.name,
        isShowDay: args.isShowDay,
      },
    },
    headers: auth,
  });
  const id = body.data?.createEventDate.id;
  if (!id) {
    throw new Error(
      `createGraphQLEventDate failed: ${JSON.stringify(body.errors ?? body)}`,
    );
  }
  return { id };
};

/** Activates an event via GraphQL and returns the operation body for assertions. */
export const postActivateGraphQLEvent = (
  app: TestApp["app"],
  auth: AuthHeaders,
  args: { eventId: string },
) =>
  postGraphQL<{ activateEvent: { id: string; status: string } }>({
    app,
    query: ACTIVATE_EVENT_MUTATION,
    variables: { eventId: args.eventId },
    headers: auth,
  });

/** Activates an event via GraphQL. Throws on error. */
export const activateGraphQLEvent = async (
  app: TestApp["app"],
  auth: AuthHeaders,
  args: { eventId: string },
): Promise<void> => {
  const body = await postActivateGraphQLEvent(app, auth, args);
  if (body.errors) {
    throw new Error(
      `activateGraphQLEvent failed: ${JSON.stringify(body.errors)}`,
    );
  }
};

/** Removes an event date via GraphQL and returns the operation body for assertions. */
export const removeGraphQLEventDate = async (
  app: TestApp["app"],
  auth: AuthHeaders,
  args: { eventDateId: string },
) =>
  postGraphQL<{ removeEventDate: string }>({
    app,
    query: REMOVE_EVENT_DATE_MUTATION,
    variables: { eventDateId: args.eventDateId },
    headers: auth,
  });

/** Creates a draft event, adds one valid future date, and activates it. */
export const createActiveGraphQLEvent = async (
  app: TestApp["app"],
  auth: AuthHeaders,
  args: { workspaceId: string; name?: string; timezone?: string },
): Promise<{ id: string }> => {
  const { id } = await createGraphQLEvent(app, auth, args);
  const startsAt = new Date(Date.now() + 60 * 60_000);
  const endsAt = new Date(Date.now() + 2 * 60 * 60_000);
  await createGraphQLEventDate(app, auth, {
    eventId: id,
    startsAt,
    endsAt,
  });
  await activateGraphQLEvent(app, auth, { eventId: id });
  return { id };
};

/** Grants an event membership via GraphQL and returns the membership id. */
export const grantGraphQLEventMembership = async (
  app: TestApp["app"],
  auth: AuthHeaders,
  args: {
    eventId: string;
    workspaceMembershipId: string;
    roleId: string;
  },
): Promise<{ id: string }> => {
  const body = await postGraphQL<{ grantEventMembership: { id: string } }>({
    app,
    query: GRANT_EVENT_MEMBERSHIP_MUTATION,
    variables: {
      input: {
        eventId: args.eventId,
        workspaceMembershipId: args.workspaceMembershipId,
        roleId: args.roleId,
      },
    },
    headers: auth,
  });
  const id = body.data?.grantEventMembership.id;
  if (!id) {
    throw new Error(
      `grantGraphQLEventMembership failed: ${JSON.stringify(body.errors ?? body)}`,
    );
  }
  return { id };
};

/** Inserts an event membership row directly for focused authorization setup. */
export const insertTestEventMembership = async (
  db: Db,
  args: {
    workspaceId: string;
    eventId: string;
    workspaceMembershipId: string;
    roleId: string;
    createdBy?: string | null;
  },
): Promise<EventMembership> => {
  const rows = await db
    .insert(eventMemberships)
    .values({
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      workspaceMembershipId: args.workspaceMembershipId,
      roleId: args.roleId,
      createdBy: args.createdBy ?? null,
    })
    .returning();
  const row = rows[0];
  if (!row) {
    throw new Error("insertTestEventMembership: insert returned no rows");
  }
  return row;
};

let cleanupDbProvider: ReturnType<typeof createDbProvider> | null = null;
let cleanupDatabaseUrl: string | null = null;

const getCleanupDb = (): Db | null => {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  if (!databaseUrl) return null;
  if (!cleanupDbProvider || cleanupDatabaseUrl !== databaseUrl) {
    cleanupDbProvider = createDbProvider(databaseUrl, { max: 1 });
    cleanupDatabaseUrl = databaseUrl;
  }
  return cleanupDbProvider.getDb();
};

const resetCreatedEventToDraft = async (eventId: string): Promise<void> => {
  const db = getCleanupDb();
  if (!db) return;
  await db.transaction(async (tx) => {
    await tx
      .delete(activityLog)
      .where(
        and(
          eq(activityLog.eventId, eventId),
          inArray(activityLog.type, [
            "event.activated",
            "event.date.created",
            "guestlist.created",
          ]),
        ),
      );
    await tx.delete(guestlists).where(eq(guestlists.eventId, eventId));
    await tx.delete(eventDates).where(eq(eventDates.eventId, eventId));
    await tx
      .update(events)
      .set({ status: "draft", archivedAt: null, updatedAt: new Date() })
      .where(eq(events.id, eventId));
  });
};
