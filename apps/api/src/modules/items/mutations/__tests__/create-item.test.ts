import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { createItemResolver } from "../create-item";

const callCreateItem = createItemResolver as unknown as (
  parent: unknown,
  args: { eventId: string; input: Record<string, unknown> },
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

type EventDateRow = {
  id: string;
  workspaceId: string;
  eventId: string;
};

const event = {
  id: eventId,
  workspaceId,
  status: "active",
  deletedAt: null,
};

type CtxOptions = {
  eventDates?: EventDateRow[];
  guestlists?: ReadonlyArray<{
    id: string;
    workspaceId: string;
    eventId: string;
    deletedAt: Date | null;
  }>;
  itemCount?: number;
  permissionKeys?: ReadonlyArray<string>;
};

const buildCtx = (options: CtxOptions = {}) => {
  const itemDateLimitsReplaceForItem = vi.fn().mockResolvedValue([]);
  const itemDateLimitsRemoveByItem = vi.fn().mockResolvedValue(undefined);
  const itemDatesReplaceForItem = vi.fn().mockResolvedValue([]);
  const itemGuestlistsReplaceForItem = vi.fn().mockResolvedValue([]);
  const itemsCreate = vi.fn().mockImplementation(async (input: unknown) => ({
    ...(input as Record<string, unknown>),
    id: itemId,
    sortOrder: options.itemCount ?? 0,
    status: "active",
    archivedAt: null,
    deletedAt: null,
    createdAt: new Date("2026-05-21T00:00:00.000Z"),
    updatedAt: new Date("2026-05-21T00:00:00.000Z"),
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
      lockEventItems: vi.fn().mockResolvedValue(undefined),
      create: itemsCreate,
      findByEventAndName: vi.fn().mockResolvedValue(null),
    },
    itemDates: {
      replaceForItem: itemDatesReplaceForItem,
    },
    itemGuestlists: {
      replaceForItem: itemGuestlistsReplaceForItem,
    },
    itemDateLimits: {
      replaceForItem: itemDateLimitsReplaceForItem,
      removeByItem: itemDateLimitsRemoveByItem,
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

  const permissionKeys = new Set(options.permissionKeys ?? ["item.create"]);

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
      eventPermissions: { load: vi.fn().mockResolvedValue(permissionKeys) },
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

describe("createItemResolver perDateLimits and appliesToMode derivation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("persists perDateLimits inside the create transaction when mode is per_date", async () => {
    const ctx = buildCtx({
      eventDates: [
        { id: dateAId, workspaceId, eventId },
        { id: dateBId, workspaceId, eventId },
      ],
    });

    await callCreateItem(
      {},
      {
        eventId,
        input: {
          name: "Per-date pass",
          category: "ACCESS",
          appliesToMode: "SPECIFIC_DATES",
          quantityLimitMode: "PER_DATE",
          eventDateIds: [dateAId, dateBId],
          perDateLimits: [
            { eventDateId: dateAId, limit: 5 },
            { eventDateId: dateBId, limit: 3 },
          ],
        },
      },
      ctx,
      {} as never,
    );

    expect(ctx.repos.itemDateLimits.replaceForItem).toHaveBeenCalledWith({
      workspaceId,
      itemId,
      limits: [
        { eventDateId: dateAId, limit: 5 },
        { eventDateId: dateBId, limit: 3 },
      ],
    });
    expect(ctx.repos.itemDates.replaceForItem).toHaveBeenCalledWith({
      workspaceId,
      itemId,
      eventDateIds: [dateAId, dateBId],
    });
  });

  it("rejects perDateLimits referencing an event date that belongs to another event", async () => {
    const foreignDate: EventDateRow = {
      id: dateAId,
      workspaceId,
      eventId: otherEventId,
    };
    const ctx = buildCtx({
      eventDates: [foreignDate],
    });

    await expect(
      callCreateItem(
        {},
        {
          eventId,
          input: {
            name: "Per-date pass",
            category: "ACCESS",
            appliesToMode: "NOT_DATE_SPECIFIC",
            quantityLimitMode: "PER_DATE",
            perDateLimits: [{ eventDateId: dateAId, limit: 5 }],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(ctx.repos.itemDateLimits.replaceForItem).not.toHaveBeenCalled();
  });

  it("rejects perDateLimits referencing an event date from another workspace", async () => {
    const foreignDate: EventDateRow = {
      id: dateAId,
      workspaceId: otherWorkspaceId,
      eventId,
    };
    const ctx = buildCtx({ eventDates: [foreignDate] });

    await expect(
      callCreateItem(
        {},
        {
          eventId,
          input: {
            name: "Cross-workspace per-date",
            category: "ACCESS",
            appliesToMode: "NOT_DATE_SPECIFIC",
            quantityLimitMode: "PER_DATE",
            perDateLimits: [{ eventDateId: dateAId, limit: 5 }],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toBeInstanceOf(ApiError);
    expect(ctx.repos.itemDateLimits.replaceForItem).not.toHaveBeenCalled();
  });

  it("rejects perDateLimits when quantityLimitMode is not per_date", async () => {
    const ctx = buildCtx({
      eventDates: [{ id: dateAId, workspaceId, eventId }],
    });

    await expect(
      callCreateItem(
        {},
        {
          eventId,
          input: {
            name: "Per-date pass",
            category: "ACCESS",
            appliesToMode: "NOT_DATE_SPECIFIC",
            quantityLimitMode: "UNLIMITED",
            perDateLimits: [{ eventDateId: dateAId, limit: 5 }],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("rejects when client sends appliesToMode that disagrees with eventDateIds (specific without ids)", async () => {
    const ctx = buildCtx();

    await expect(
      callCreateItem(
        {},
        {
          eventId,
          input: {
            name: "Conflict 1",
            category: "ACCESS",
            appliesToMode: "SPECIFIC_DATES",
            eventDateIds: [],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("rejects when client sends NOT_DATE_SPECIFIC alongside non-empty eventDateIds", async () => {
    const ctx = buildCtx({
      eventDates: [{ id: dateAId, workspaceId, eventId }],
    });

    await expect(
      callCreateItem(
        {},
        {
          eventId,
          input: {
            name: "Conflict 2",
            category: "ACCESS",
            appliesToMode: "NOT_DATE_SPECIFIC",
            eventDateIds: [dateAId],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("rejects perDateLimits whose event date is not in the selected scope", async () => {
    const ctx = buildCtx({
      eventDates: [
        { id: dateAId, workspaceId, eventId },
        { id: dateBId, workspaceId, eventId },
      ],
    });

    await expect(
      callCreateItem(
        {},
        {
          eventId,
          input: {
            name: "Selected-but-out-of-scope",
            category: "ACCESS",
            appliesToMode: "SPECIFIC_DATES",
            quantityLimitMode: "PER_DATE",
            eventDateIds: [dateAId],
            perDateLimits: [{ eventDateId: dateBId, limit: 5 }],
          },
        },
        ctx,
        {} as never,
      ),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("Decision A: per_date mode with no perDateLimits and no rows persists with zero limit rows", async () => {
    const ctx = buildCtx();

    await callCreateItem(
      {},
      {
        eventId,
        input: {
          name: "Per-date no limits",
          category: "ACCESS",
          appliesToMode: "NOT_DATE_SPECIFIC",
          quantityLimitMode: "PER_DATE",
        },
      },
      ctx,
      {} as never,
    );

    expect(ctx.repos.items.create).toHaveBeenCalledWith(
      expect.objectContaining({ quantityLimitMode: "per_date" }),
    );
    expect(ctx.repos.itemDateLimits.replaceForItem).not.toHaveBeenCalled();
  });
});

describe("createItemResolver eventDateIds and appliesToMode derivation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("accepts NOT_DATE_SPECIFIC with no eventDateIds (derived all-dates)", async () => {
    const ctx = buildCtx();
    await callCreateItem(
      {},
      {
        eventId,
        input: {
          name: "All dates",
          category: "MERCH",
          appliesToMode: "NOT_DATE_SPECIFIC",
        },
      },
      ctx,
      {} as never,
    );
    expect(ctx.repos.itemDates.replaceForItem).toHaveBeenCalledWith({
      workspaceId,
      itemId,
      eventDateIds: [],
    });
  });

  it("accepts SPECIFIC_DATES with a populated eventDateIds (derived specific)", async () => {
    const ctx = buildCtx({
      eventDates: [{ id: dateAId, workspaceId, eventId }],
    });
    await callCreateItem(
      {},
      {
        eventId,
        input: {
          name: "Specific dates",
          category: "LOGISTICS",
          appliesToMode: "SPECIFIC_DATES",
          eventDateIds: [dateAId],
        },
      },
      ctx,
      {} as never,
    );
    expect(ctx.repos.itemDates.replaceForItem).toHaveBeenCalledWith({
      workspaceId,
      itemId,
      eventDateIds: [dateAId],
    });
  });
});
