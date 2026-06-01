import { describe, expect, it, vi } from "vitest";
import { activityLogEntryFieldResolvers } from "./fields";

const resolveActivityEvent =
  activityLogEntryFieldResolvers.event as unknown as (
    parent: typeof activityParent,
    args: Record<PropertyKey, never>,
    ctx: unknown,
    info: never,
  ) => Promise<unknown>;

const eventRow = {
  id: "event-1",
  workspaceId: "workspace-1",
  imageFileId: null,
  name: "Private event",
  description: null,
  location: null,
  timezone: "Europe/Amsterdam",
  status: "draft",
  archivedAt: null,
  deletedAt: null,
  createdBy: "user-1",
  updatedBy: null,
  createdAt: new Date("2026-05-01T00:00:00.000Z"),
  updatedAt: new Date("2026-05-01T00:00:00.000Z"),
};

const activityParent = {
  id: "activity-1",
  workspaceId: "workspace-1",
  eventId: eventRow.id,
  actorType: "user",
  actorUserId: "user-1",
  actorLabel: "Tester",
  type: "event.updated",
  summary: "Updated event",
  targetType: "event",
  targetId: eventRow.id,
  metadata: {},
  createdAt: new Date("2026-05-02T00:00:00.000Z"),
};

describe("activityLogEntryFieldResolvers.event", () => {
  it("returns null when the viewer can see activity but lacks event.view", async () => {
    const ctx = {
      user: { id: "viewer-1" },
      loaders: {
        eventById: { load: vi.fn().mockResolvedValue(eventRow) },
        eventDatesByEventId: { load: vi.fn().mockResolvedValue([]) },
        eventPermissions: {
          load: vi.fn().mockResolvedValue(new Set(["event.activity.view"])),
        },
      },
    };

    const result = await resolveActivityEvent(
      activityParent,
      {},
      ctx,
      {} as never,
    );

    expect(result).toBeNull();
    expect(ctx.loaders.eventPermissions.load).toHaveBeenCalledWith({
      userId: "viewer-1",
      eventId: eventRow.id,
    });
    expect(ctx.loaders.eventDatesByEventId.load).not.toHaveBeenCalled();
  });
});
