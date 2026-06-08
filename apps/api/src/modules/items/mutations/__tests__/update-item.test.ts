import type { Item } from "@runsheet/database";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { updateItemResolver } from "../update-item";

const callUpdateItem = updateItemResolver as unknown as (
  parent: unknown,
  args: { itemId: string; input: Record<string, unknown> },
  ctx: unknown,
  info: never,
) => Promise<unknown>;

const workspaceId = "11111111-1111-4111-8111-111111111111";
const otherWorkspaceId = "22222222-2222-4222-8222-222222222222";
const eventId = "33333333-3333-4333-8333-333333333333";
const otherEventId = "44444444-4444-4444-8444-444444444444";
const userId = "55555555-5555-4555-8555-555555555555";
const itemId = "66666666-6666-4666-8666-666666666666";
const dateAId = "77777777-7777-4777-8777-777777777777";
const dateBId = "88888888-8888-4888-8888-888888888888";
const membershipId = "99999999-9999-4999-8999-999999999999";
const roleId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const guestlistAId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const guestlistBId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const attendeeAId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

type EventDateRow = {
  id: string;
  workspaceId: string;
  eventId: string;
};

type AssignedItemRow = {
  attendeeId: string;
  itemId: string;
  eventDateId: string | null;
};

type AttendeeRow = {
  id: string;
  guestlistId: string;
};

const event = {
  id: eventId,
  workspaceId,
  status: "active",
  deletedAt: null,
};

const baseItem: Item = {
  id: itemId,
  workspaceId,
  eventId,
  name: "Existing item",
  description: null,
  category: "access",
  appliesToMode: "not_date_specific",
  assignmentScope: "attendees",
  quantityLimitMode: "unlimited",
  quantityLimit: null,
  color: null,
  icon: null,
  sortOrder: 0,
  status: "active",
  archivedAt: null,
  deletedAt: null,
  createdByUserId: userId,
  updatedByUserId: userId,
  createdAt: new Date("2026-05-21T00:00:00.000Z"),
  updatedAt: new Date("2026-05-21T00:00:00.000Z"),
};

type CtxOptions = {
  item?: Item;
  eventDates?: EventDateRow[];
  itemDateLinks?: ReadonlyArray<{ itemId: string; eventDateId: string }>;
  itemGuestlistLinks?: ReadonlyArray<{ itemId: string; guestlistId: string }>;
  guestlists?: ReadonlyArray<{
    id: string;
    workspaceId: string;
    eventId: string;
    deletedAt: Date | null;
  }>;
  assignedItems?: readonly AssignedItemRow[];
  attendees?: readonly AttendeeRow[];
};

const buildCtx = (options: CtxOptions = {}) => {
  const itemToUse = options.item ?? baseItem;
  const itemDateLimitsReplaceForItem = vi.fn().mockResolvedValue([]);
  const itemDateLimitsRemoveByItem = vi.fn().mockResolvedValue(undefined);
  const itemDateLimitsRemoveByItemForEventDatesNotIn = vi
    .fn()
    .mockResolvedValue(undefined);
  const itemDatesReplaceForItem = vi.fn().mockResolvedValue([]);
  const itemGuestlistsReplaceForItem = vi.fn().mockResolvedValue([]);
  const itemsUpdate = vi
    .fn()
    .mockImplementation(async (_id: string, patch: Partial<Item>) => ({
      ...itemToUse,
      ...patch,
      updatedAt: new Date(),
    }));

  const repos = {
    eventDates: {
      findByIds: vi
        .fn()
        .mockImplementation(async ({ ids }: { ids: readonly string[] }) =>
          (options.eventDates ?? []).filter((row) => ids.includes(row.id)),
        ),
    },
    events: {
      findById: vi.fn().mockResolvedValue(event),
    },
    guestlists: {
      findByIds: vi
        .fn()
        .mockImplementation(async ({ ids }: { ids: readonly string[] }) =>
          (options.guestlists ?? []).filter((row) => ids.includes(row.id)),
        ),
    },
    items: {
      findById: vi.fn().mockResolvedValue(itemToUse),
      findByEventAndName: vi.fn().mockResolvedValue(null),
      update: itemsUpdate,
    },
    attendees: {
      findByIds: vi
        .fn()
        .mockImplementation(async ({ ids }: { ids: readonly string[] }) =>
          (options.attendees ?? []).filter((row) => ids.includes(row.id)),
        ),
    },
    assignedItems: {
      listByItemIds: vi
        .fn()
        .mockImplementation(
          async ({ itemIds }: { itemIds: readonly string[] }) =>
            (options.assignedItems ?? []).filter((row) =>
              itemIds.includes(row.itemId),
            ),
        ),
    },
    itemDates: {
      replaceForItem: itemDatesReplaceForItem,
      listByItemIds: vi.fn().mockResolvedValue(options.itemDateLinks ?? []),
    },
    itemGuestlists: {
      replaceForItem: itemGuestlistsReplaceForItem,
      listByItemIds: vi
        .fn()
        .mockResolvedValue(options.itemGuestlistLinks ?? []),
    },
    itemDateLimits: {
      replaceForItem: itemDateLimitsReplaceForItem,
      removeByItem: itemDateLimitsRemoveByItem,
      removeByItemForEventDatesNotIn:
        itemDateLimitsRemoveByItemForEventDatesNotIn,
    },
    activityLog: {
      insert: vi.fn().mockResolvedValue(undefined),
    },
  };

  const db = {
    transaction: vi.fn().mockImplementation(async (callback: unknown) =>
      (callback as (arg: { repos: typeof repos }) => unknown)({
        repos,
      }),
    ),
  };

  const membership = {
    id: membershipId,
    userId,
    workspaceId,
    roleId,
    status: "active",
    deletedAt: null,
  };
  const role = {
    id: roleId,
    scope: "workspace",
    permissions: [],
    deletedAt: null,
  };
  const workspaceRow = {
    id: workspaceId,
    name: "Test workspace",
    slug: "test",
    deletedAt: null,
    deactivatedAt: null,
  };

  const ctx = {
    user: { id: userId },
    session: {
      id: "session-1",
      userId,
      expiresAt: new Date("2026-12-31T00:00:00.000Z"),
    },
    repos,
    db,
    loaders: {
      eventPermissions: {
        load: vi.fn().mockResolvedValue(new Set(["item.update", "item.view"])),
      },
      eventById: { load: vi.fn().mockResolvedValue(event) },
      workspaceMembershipByUserAndWorkspace: {
        load: vi.fn().mockResolvedValue(membership),
      },
      workspaceById: { load: vi.fn().mockResolvedValue(workspaceRow) },
      roleById: { load: vi.fn().mockResolvedValue(role) },
      eventMembershipsByMembershipId: { load: vi.fn().mockResolvedValue([]) },
      eventAccessSummaryByMembershipId: {
        load: vi.fn().mockResolvedValue({
          memberships: [],
          permissionKeysByEventId: new Map<string, ReadonlySet<string>>(),
        }),
      },
    },
  };

  return ctx;
};

describe("updateItemResolver perDateLimits semantics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("leaves existing rows alone when mode stays per_date and perDateLimits is omitted", async () => {
    const item: Item = { ...baseItem, quantityLimitMode: "per_date" };
    const ctx = buildCtx({ item });

    await callUpdateItem(
      {},
      {
        itemId,
        input: { name: "Renamed only" },
      },
      ctx,
      {} as never,
    );

    expect(ctx.repos.itemDateLimits.replaceForItem).not.toHaveBeenCalled();
    expect(ctx.repos.itemDateLimits.removeByItem).not.toHaveBeenCalled();
    expect(
      ctx.repos.itemDateLimits.removeByItemForEventDatesNotIn,
    ).not.toHaveBeenCalled();
  });

  it("deletes all rows when mode flips away from per_date and perDateLimits is omitted", async () => {
    const item: Item = { ...baseItem, quantityLimitMode: "per_date" };
    const ctx = buildCtx({ item });

    await callUpdateItem(
      {},
      {
        itemId,
        input: {
          quantityLimitMode: "UNLIMITED",
          quantityLimit: null,
        },
      },
      ctx,
      {} as never,
    );

    expect(ctx.repos.itemDateLimits.removeByItem).toHaveBeenCalledWith(itemId);
  });

  it("replaces all rows when perDateLimits is supplied", async () => {
    const item: Item = { ...baseItem, quantityLimitMode: "per_date" };
    const ctx = buildCtx({
      item,
      eventDates: [{ id: dateAId, workspaceId, eventId }],
    });

    await callUpdateItem(
      {},
      {
        itemId,
        input: {
          perDateLimits: [{ eventDateId: dateAId, limit: 9 }],
        },
      },
      ctx,
      {} as never,
    );

    expect(ctx.repos.itemDateLimits.replaceForItem).toHaveBeenCalledWith({
      workspaceId,
      itemId,
      limits: [{ eventDateId: dateAId, limit: 9 }],
    });
  });

  it("drops rows whose eventDate is no longer in scope when shrinking item_dates", async () => {
    const item: Item = {
      ...baseItem,
      quantityLimitMode: "per_date",
      appliesToMode: "specific_dates",
    };
    const ctx = buildCtx({
      item,
      eventDates: [{ id: dateAId, workspaceId, eventId }],
      itemDateLinks: [
        { itemId, eventDateId: dateAId },
        { itemId, eventDateId: dateBId },
      ],
    });

    await callUpdateItem(
      {},
      {
        itemId,
        input: {
          appliesToMode: "SPECIFIC_DATES",
          eventDateIds: [dateAId],
        },
      },
      ctx,
      {} as never,
    );

    expect(
      ctx.repos.itemDateLimits.removeByItemForEventDatesNotIn,
    ).toHaveBeenCalledWith({
      itemId,
      keepEventDateIds: [dateAId],
    });
  });

  it("rejects perDateLimits whose eventDate is not in the post-write selected scope", async () => {
    const item: Item = { ...baseItem, quantityLimitMode: "per_date" };
    const ctx = buildCtx({
      item,
      eventDates: [
        { id: dateAId, workspaceId, eventId },
        { id: dateBId, workspaceId, eventId },
      ],
    });

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: {
            appliesToMode: "SPECIFIC_DATES",
            eventDateIds: [dateAId],
            perDateLimits: [{ eventDateId: dateBId, limit: 5 }],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("rejects perDateLimits referencing an event date from another event", async () => {
    const item: Item = { ...baseItem, quantityLimitMode: "per_date" };
    const ctx = buildCtx({
      item,
      eventDates: [{ id: dateAId, workspaceId, eventId: otherEventId }],
    });

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: {
            perDateLimits: [{ eventDateId: dateAId, limit: 5 }],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("rejects perDateLimits referencing an event date from another workspace", async () => {
    const item: Item = { ...baseItem, quantityLimitMode: "per_date" };
    const ctx = buildCtx({
      item,
      eventDates: [{ id: dateAId, workspaceId: otherWorkspaceId, eventId }],
    });

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: {
            perDateLimits: [{ eventDateId: dateAId, limit: 5 }],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("rejects perDateLimits when quantityLimitMode is not per_date", async () => {
    const ctx = buildCtx();

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: {
            quantityLimitMode: "TOTAL",
            quantityLimit: 10,
            perDateLimits: [{ eventDateId: dateAId, limit: 5 }],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
});

describe("updateItemResolver appliesToMode conflict refinement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when client sends NOT_DATE_SPECIFIC with non-empty eventDateIds", async () => {
    const ctx = buildCtx({
      eventDates: [{ id: dateAId, workspaceId, eventId }],
    });

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: {
            appliesToMode: "NOT_DATE_SPECIFIC",
            eventDateIds: [dateAId],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("rejects when client sends SPECIFIC_DATES with empty eventDateIds", async () => {
    const ctx = buildCtx();

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: {
            appliesToMode: "SPECIFIC_DATES",
            eventDateIds: [],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
});

describe("updateItemResolver assigned-item availability guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects changing an item with undated assigned rows to specific dates", async () => {
    const ctx = buildCtx({
      eventDates: [{ id: dateAId, workspaceId, eventId }],
      assignedItems: [{ itemId, attendeeId: attendeeAId, eventDateId: null }],
    });

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: {
            appliesToMode: "SPECIFIC_DATES",
            eventDateIds: [dateAId],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "ASSIGNED_ITEM_DATE_REQUIRED" });
    expect(ctx.repos.items.update).not.toHaveBeenCalled();
  });

  it("rejects shrinking specific dates when assigned rows use a removed date", async () => {
    const item: Item = { ...baseItem, appliesToMode: "specific_dates" };
    const ctx = buildCtx({
      item,
      eventDates: [{ id: dateAId, workspaceId, eventId }],
      itemDateLinks: [
        { itemId, eventDateId: dateAId },
        { itemId, eventDateId: dateBId },
      ],
      assignedItems: [
        { itemId, attendeeId: attendeeAId, eventDateId: dateBId },
      ],
    });

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: {
            appliesToMode: "SPECIFIC_DATES",
            eventDateIds: [dateAId],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "ASSIGNED_ITEM_DATE_UNAVAILABLE" });
    expect(ctx.repos.items.update).not.toHaveBeenCalled();
  });

  it("rejects guestlist targeting that excludes attendees with assigned rows", async () => {
    const ctx = buildCtx({
      guestlists: [{ id: guestlistAId, workspaceId, eventId, deletedAt: null }],
      assignedItems: [{ itemId, attendeeId: attendeeAId, eventDateId: null }],
      attendees: [{ id: attendeeAId, guestlistId: guestlistBId }],
    });

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: { guestlistIds: [guestlistAId] },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({
      code: "ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE",
    });
    expect(ctx.repos.items.update).not.toHaveBeenCalled();
  });

  it("rejects removing attendee assignment scope while assigned rows exist", async () => {
    const ctx = buildCtx({
      assignedItems: [{ itemId, attendeeId: attendeeAId, eventDateId: null }],
    });

    await expect(
      callUpdateItem(
        {},
        {
          itemId,
          input: { assignmentScope: "ORDERS" },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "ASSIGNED_ITEM_SCOPE_UNAVAILABLE" });
    expect(ctx.repos.items.update).not.toHaveBeenCalled();
  });

  it("allows item rule updates when existing assigned rows remain available", async () => {
    const item: Item = { ...baseItem, appliesToMode: "specific_dates" };
    const ctx = buildCtx({
      item,
      eventDates: [{ id: dateAId, workspaceId, eventId }],
      guestlists: [{ id: guestlistAId, workspaceId, eventId, deletedAt: null }],
      itemDateLinks: [{ itemId, eventDateId: dateAId }],
      itemGuestlistLinks: [{ itemId, guestlistId: guestlistAId }],
      assignedItems: [
        { itemId, attendeeId: attendeeAId, eventDateId: dateAId },
      ],
      attendees: [{ id: attendeeAId, guestlistId: guestlistAId }],
    });

    await callUpdateItem(
      {},
      {
        itemId,
        input: {
          name: "Still available",
          appliesToMode: "SPECIFIC_DATES",
          eventDateIds: [dateAId],
          guestlistIds: [guestlistAId],
        },
      },
      ctx,
      {} as never,
    );

    expect(ctx.repos.items.update).toHaveBeenCalledWith(
      itemId,
      expect.objectContaining({ name: "Still available" }),
    );
  });
});
