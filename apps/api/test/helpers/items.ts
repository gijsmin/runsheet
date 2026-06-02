import { activityLog } from "@runsheet/database";
import { eq } from "drizzle-orm";
import type { TestApp } from "./app";
import { createProGraphQLWorkspace } from "./billing";
import {
  createGraphQLEvent,
  createGraphQLEventDate,
  type TestEventDateInput,
} from "./events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "./graphql";

export const CREATE_GUESTLIST = /* GraphQL */ `
  mutation CreateGuestlist($eventId: ID!, $input: CreateGuestlistInput!) {
    createGuestlist(eventId: $eventId, input: $input) {
      id
      name
      status
    }
  }
`;

export const CREATE_ITEM = /* GraphQL */ `
  mutation CreateItem($eventId: ID!, $input: CreateItemInput!) {
    createItem(eventId: $eventId, input: $input) {
      id
      name
      description
      category
      appliesToMode
      assignmentScope
      quantityLimitMode
      quantityLimit
      color
      icon
      sortOrder
      status
      dates { id name }
      targetGuestlists { id name status }
    }
  }
`;

export const UPDATE_ITEM = /* GraphQL */ `
  mutation UpdateItem($itemId: ID!, $input: UpdateItemInput!) {
    updateItem(itemId: $itemId, input: $input) {
      id
      name
      description
      category
      appliesToMode
      assignmentScope
      quantityLimitMode
      quantityLimit
      color
      icon
      dates { id }
      targetGuestlists { id }
    }
  }
`;

export const ITEM_EVENT_QUERY = /* GraphQL */ `
  query ItemEvent($id: ID!) {
    item(id: $id) {
      id
      event { id scheduleState }
    }
  }
`;

export const ARCHIVE_ITEM = /* GraphQL */ `
  mutation ArchiveItem($itemId: ID!) {
    archiveItem(itemId: $itemId) { id status }
  }
`;

export const RESTORE_ITEM = /* GraphQL */ `
  mutation RestoreItem($itemId: ID!) {
    restoreItem(itemId: $itemId) { id status sortOrder }
  }
`;

export const REORDER_ITEMS = /* GraphQL */ `
  mutation ReorderItems($eventId: ID!, $input: ReorderItemsInput!) {
    reorderItems(eventId: $eventId, input: $input) { id sortOrder status }
  }
`;

export const EVENT_ITEMS = /* GraphQL */ `
  query EventItems($eventId: ID!, $filter: ItemsFilter) {
    event(id: $eventId) {
      id
      items(filter: $filter) {
        id
        name
        sortOrder
        status
        dates { id }
        targetGuestlists { id }
      }
    }
  }
`;

export const ITEM_QUERY = /* GraphQL */ `
  query Item($id: ID!) {
    item(id: $id) { id name }
  }
`;

export type ItemResult = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  appliesToMode: string;
  assignmentScope: string;
  quantityLimitMode: string;
  quantityLimit: number | null;
  color: string | null;
  icon: string | null;
  sortOrder: number;
  status: string;
  dates: Array<{ id: string; name?: string | null }>;
  targetGuestlists: Array<{ id: string; name?: string; status?: string }>;
};

export type ItemScenarioUser = Awaited<ReturnType<typeof registerGraphQLUser>>;

export type ItemScenario = {
  owner: ItemScenarioUser;
  workspaceId: string;
  event: { id: string };
  dates: Array<{ id: string }>;
  guestlists: Array<{ id: string }>;
};

export type ItemScenarioOptions = {
  owner?: ItemScenarioUser;
  workspace?: "free" | "pro";
  workspaceName?: string;
  eventName?: string;
  dates?: readonly Omit<TestEventDateInput, "eventId">[];
  guestlists?: readonly string[];
};

/** Creates the common owner/workspace/event/date/guestlist setup used by item resolver tests. */
export const createItemScenario = async (
  testApp: TestApp,
  options: ItemScenarioOptions = {},
): Promise<ItemScenario> => {
  const owner = options.owner ?? (await registerGraphQLUser(testApp.app));
  const workspaceId =
    options.workspace === "pro"
      ? await createProGraphQLWorkspace(testApp, owner.auth)
      : await createGraphQLWorkspace(
          testApp.app,
          owner.auth,
          options.workspaceName,
        );
  const event = await createGraphQLEvent(testApp.app, owner.auth, {
    workspaceId,
    ...(options.eventName !== undefined ? { name: options.eventName } : {}),
  });
  const dates: ItemScenario["dates"] = [];
  for (const date of options.dates ?? []) {
    dates.push(
      await createGraphQLEventDate(testApp.app, owner.auth, {
        eventId: event.id,
        ...date,
      }),
    );
  }
  const guestlists: ItemScenario["guestlists"] = [];
  for (const name of options.guestlists ?? []) {
    guestlists.push(
      await createGraphQLGuestlist(testApp, owner.auth, event.id, name),
    );
  }
  return { owner, workspaceId, event, dates, guestlists };
};

export const createGraphQLGuestlist = async (
  testApp: TestApp,
  headers: AuthHeaders,
  eventId: string,
  name: string,
): Promise<{ id: string }> => {
  const body = await postGraphQL<{ createGuestlist: { id: string } }>({
    app: testApp.app,
    query: CREATE_GUESTLIST,
    variables: { eventId, input: { name } },
    headers,
  });
  expectNoGraphQLErrors(body);
  const id = body.data?.createGuestlist.id;
  if (!id) throw new Error("guestlist not created");
  return { id };
};

export const createGraphQLItem = async (
  testApp: TestApp,
  headers: AuthHeaders,
  eventId: string,
  input: Record<string, unknown>,
): Promise<ItemResult> => {
  const body = await postGraphQL<{ createItem: ItemResult }>({
    app: testApp.app,
    query: CREATE_ITEM,
    variables: { eventId, input },
    headers,
  });
  expectNoGraphQLErrors(body);
  const item = body.data?.createItem;
  if (!item) throw new Error("item not created");
  return item;
};

export const expectInvalidCreateItem = async (
  testApp: TestApp,
  headers: AuthHeaders,
  eventId: string,
  input: Record<string, unknown>,
): Promise<void> => {
  const body = await postGraphQL({
    app: testApp.app,
    query: CREATE_ITEM,
    variables: { eventId, input },
    headers,
  });
  expectGraphQLErrorCode(body, "INVALID_INPUT");
};

export const expectInvalidMutation = async (
  testApp: TestApp,
  headers: AuthHeaders,
  query: string,
  variables: Record<string, unknown>,
): Promise<void> => {
  const body = await postGraphQL({
    app: testApp.app,
    query,
    variables,
    headers,
  });
  expectGraphQLErrorCode(body, "INVALID_INPUT");
};

export const countActivity = async (
  testApp: TestApp,
  type: string,
): Promise<number> => {
  const rows = await testApp
    .getDb()
    .select()
    .from(activityLog)
    .where(eq(activityLog.type, type));
  return rows.length;
};

export const futureIso = (hoursFromNow: number): string =>
  new Date(Date.now() + hoursFromNow * 60 * 60_000).toISOString();
